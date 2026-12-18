"""Regenerate public source tables. Python 3, standard library, no account needed."""
import argparse
import datetime as dt
import io
import json
from pathlib import Path
import urllib.parse
import urllib.request
import zipfile

DOCS = Path(__file__).resolve().parents[1] / 'docs'
TODAY = dt.datetime.now(dt.timezone.utc).date().isoformat()
START, SPLIT, END = '2024-12-30', '2029-01-01', '2033-01-02'


def download(url):
    with urllib.request.urlopen(url, timeout=60) as response:
        return response.read()


def script(name, data):
    value = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003C')
    return f'const {name}={value};\n'


def horizons(target, start, end, step):
    """Horizons quantity 31, apparent geocentric ecliptic coordinates of date."""
    params = dict(COMMAND=target, OBJ_DATA='NO', MAKE_EPHEM='YES', EPHEM_TYPE='OBSERVER',
                  CENTER='500@399', START_TIME=start, STOP_TIME=end, STEP_SIZE=f'{step}h',
                  QUANTITIES='31', CSV_FORMAT='YES')
    query = urllib.parse.urlencode({k: f"'{v}'" for k, v in params.items()})
    body = json.loads(download('https://ssd.jpl.nasa.gov/api/horizons.api?format=json&' + query))
    text = body['result']
    target_info = text.split('Target body name:')[1].splitlines()[0]
    print(target_info, start, end)
    if f'({target})' not in target_info or 'GEOCENTRIC' not in text:
        raise ValueError('Unexpected target or centre')
    when = dt.datetime.fromisoformat(start)
    tick = dt.timedelta(hours=step)
    points = []
    for row in text.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        parts = row.split(',')
        longitude = float(parts[3])
        if dt.datetime.strptime(parts[0].strip(), '%Y-%b-%d %H:%M') != when or not 0 <= longitude < 360:
            raise ValueError(f'Invalid or missing sample at {when}')
        points.append(round(longitude * 100000))
        when += tick
    if when != dt.datetime.fromisoformat(end) + tick:
        raise ValueError('Incomplete Horizons series')
    return points


def hko_calendar():
    # HKO T2024c records the last lunar month start before 2025.
    starts, terms = {'2024-12-31': '十二月'}, {}
    for year in range(2025, 2033):
        url = f'https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T{year}c.txt'
        rows = download(url).decode('utf-8-sig').splitlines()[3:]
        day = dt.date(year, 1, 1)
        for line in rows:
            fields = line.split()
            if not fields:
                continue
            if dt.datetime.strptime(fields[0], '%Y年%m月%d日').date() != day:
                raise ValueError(f'Unexpected HKO date at {day}')
            if len(fields) == 4:
                terms[day.isoformat()] = fields[3]
            if fields[1].endswith('月'):
                starts[day.isoformat()] = fields[1]
            day += dt.timedelta(days=1)
        if day != dt.date(year+1, 1, 1) or len(terms) != 24 * (year - 2024):
            raise ValueError(f'Incomplete HKO table for {year}')
    return starts, terms


def sky():
    # Keep JPL calls serial. Split the lunar series below the 10,000-row limit.
    moon = horizons(301, START, SPLIT, 6)
    second = horizons(301, SPLIT, END, 6)
    if moon[-1] != second[0]:
        raise ValueError('Inconsistent lunar longitude at series boundary')
    moon.extend(second[1:])
    planets = [horizons(target, START, END, 24) for target in (199, 299, 599)]
    starts, terms = hko_calendar()
    text = ('// NASA/JPL Horizons, apparent geocentric longitudes of date, 0.00001 degrees.\n'
            '// From 2024-12-30 00 UTC. Moon every 6h. Mercury, Venus, Jupiter every 24h.\n'
            '// Lunar month starts and solar terms from Hong Kong Observatory.\n')
    text += script('MOON_LONGITUDES', moon) + script('PLANET_LONGITUDES', planets)
    text += script('HKO_TERMS', terms) + script('HKO_STARTS', starts) + script('SKY_RETRIEVED', TODAY)
    (DOCS / 'sky-data.js').write_text(text, encoding='utf8')


def cities():
    url = 'https://download.geonames.org/export/dump/cities15000.zip'
    with zipfile.ZipFile(io.BytesIO(download(url))) as archive:
        rows = [r.split('\t') for r in archive.read('cities15000.txt').decode().splitlines()]
    rows.sort(key=lambda r: -int(r[14]))
    names = CITY_NAMES.copy()
    zones = sorted({r[17] for r in rows if r[17]})
    indices = {zone: i for i, zone in enumerate(zones)}
    data = []
    for r in rows:
        name, country, zone = r[2], r[8], r[17]
        if not zone or country in ('HK', 'MO'):
            continue
        label = names.pop(name, '') if int(r[14]) > 70000 else ''
        entry = [name, round(float(r[4]), 3), round(float(r[5]), 3), country, indices[zone]]
        data.append(entry + ([label] if label else []))
    print(len(data), 'cities. Unmatched translations:', names)
    text = f'// Derived from GeoNames cities15000 (CC BY 4.0), {TODAY}. Coordinates rounded, names adapted.\n'
    text += script('CITY_ZONES', zones) + script('CITIES', data)
    (DOCS / 'cities.js').write_text(text, encoding='utf8')


CITY_NAMES = {
    "Guangzhou": "廣州",
    "Shenzhen": "深圳",
    "Beijing": "北京",
    "Shanghai": "上海",
    "Dongguan": "東莞",
    "Huizhou": "惠州",
    "Zhongshan": "中山",
    "Zhuhai": "珠海",
    "Foshan": "佛山",
    "Taipei": "台北",
    "New Taipei City": "新北",
    "Taichung": "台中",
    "Tainan": "台南",
    "Kaohsiung": "高雄",
    "Taoyuan": "桃園",
    "Singapore": "新加坡",
    "Tokyo": "東京",
    "Osaka": "大阪",
    "Kyoto": "京都",
    "Sapporo": "札幌",
    "Fukuoka": "福岡",
    "Nagoya": "名古屋",
    "Naha": "那霸",
    "Seoul": "首爾",
    "Busan": "釜山",
    "Bangkok": "曼谷",
    "Chiang Mai": "清邁",
    "Phuket": "布吉",
    "Kuala Lumpur": "吉隆坡",
    "Hanoi": "河內",
    "Ho Chi Minh City": "胡志明市",
    "Manila": "馬尼拉",
    "Jakarta": "雅加達",
    "Sydney": "悉尼",
    "Melbourne": "墨爾本",
    "Auckland": "奧克蘭",
    "Brisbane": "布里斯本",
    "Perth": "珀斯",
    "London": "倫敦",
    "Manchester": "曼徹斯特",
    "Paris": "巴黎",
    "Edinburgh": "愛丁堡",
    "Berlin": "柏林",
    "Rome": "羅馬",
    "Milan": "米蘭",
    "Madrid": "馬德里",
    "Amsterdam": "阿姆斯特丹",
    "Dublin": "都柏林",
    "New York City": "紐約",
    "Los Angeles": "洛杉磯",
    "San Francisco": "三藩市",
    "Chicago": "芝加哥",
    "Seattle": "西雅圖",
    "Toronto": "多倫多",
    "Vancouver": "溫哥華",
    "Calgary": "卡加利",
    "Montreal": "滿地可",
    "Dubai": "杜拜",
    "Delhi": "德里",
    "Mumbai": "孟買",
    "Chengdu": "成都",
    "Hangzhou": "杭州",
    "Xiamen": "廈門",
    "Nanjing": "南京",
    "Xi'an": "西安",
    "Suzhou": "蘇州",
    "Tianjin": "天津",
    "Wuhan": "武漢",
    "Chongqing": "重慶",
    "Changsha": "長沙",
    "Fuzhou": "福州",
    "Kunming": "昆明",
    "Guilin": "桂林",
    "Shantou": "汕頭",
    "Qingdao": "青島",
    "Harbin": "哈爾濱",
    "Sanya": "三亞",
    "Haikou": "海口",
    "Honolulu": "檀香山"
}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dataset', choices=('sky', 'cities', 'all'), default='all', nargs='?')
    args = parser.parse_args()
    if args.dataset in ('sky', 'all'):
        sky()
    if args.dataset in ('cities', 'all'):
        cities()

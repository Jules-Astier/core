import {
    MacCmsVodProvider,
    type CatalogEntry
} from '../../utils/maccms-vod.js';

const BASE_URL = 'https://www.hongniuzy2.com';

// The catalog has no TMDB IDs. Match reviewed titles and seasons by catalog ID.
const entries = new Map<string, CatalogEntry>([
    ['tv:1403:1', { id: 13647, title: '神盾局特工 第一季', year: '2013' }],
    ['tv:63639:1', { id: 75095, title: '苍穹浩瀚 第一季', year: '2015' }],
    ['tv:63639:6', { id: 75294, title: '苍穹浩瀚 第六季', year: '2021' }],
    [
        'tv:67198:1',
        { id: 27334, title: '星际迷航：发现号 第一季', year: '2017' }
    ],
    [
        'tv:67198:2',
        { id: 27335, title: '星际迷航：发现号 第二季', year: '2019' }
    ],
    [
        'tv:67198:3',
        { id: 27416, title: '星际迷航：发现号 第三季', year: '2020' }
    ],
    [
        'tv:67198:4',
        { id: 87092, title: '星际迷航：发现号 第四季', year: '2021' }
    ],
    [
        'tv:67198:5',
        { id: 88155, title: '星际迷航：发现号 第五季', year: '2024' }
    ],
    ['tv:158756:3', { id: 92251, title: '冰球小子 第三季', year: '2024' }],
    ['tv:211288:2', { id: 98382, title: '寻踪者 第二季', year: '2024' }],
    ['tv:211288:3', { id: 119640, title: '寻踪者第三季', year: '2025' }],
    ['tv:244447:1', { id: 117174, title: '狩猎之妻 第一季', year: '2025' }],
    ['tv:244447:2', { id: 201092, title: '狩猎之妻第二季', year: '2026' }],
    ['tv:247718:1', { id: 108090, title: '黑帮领地', year: '2025' }],
    ['tv:247718:2', { id: 194601, title: '黑帮领地第二季', year: '2026' }],
    ['tv:248830:1', { id: 111888, title: '一杆入魂', year: '2025' }],
    ['tv:248830:2', { id: 199048, title: '一杆入魂第二季', year: '2026' }],
    [
        'movie:566525',
        { id: 66852, title: '尚气与十环传奇', year: '2021', movieLabel: '正片' }
    ],
    [
        'movie:1137888',
        {
            id: 201591,
            title: '丢失的圣诞礼物',
            year: '2026',
            movieLabel: '正片'
        }
    ]
]);

export class HongniuProvider extends MacCmsVodProvider {
    readonly id = 'hongniu';
    readonly name = 'Hongniu';
    readonly BASE_URL = BASE_URL;
    readonly enabled: boolean;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super(
            {
                url: `${BASE_URL}/api.php/provide/vod`,
                player: 'hnm3u8',
                origins: ['https://hn.bfvvs.com'],
                entries
            },
            fetchImpl
        );
        this.enabled = environment.HONGNIU_ENABLED === 'true';
    }
}

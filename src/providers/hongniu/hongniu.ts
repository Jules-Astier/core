import {
    MacCmsVodProvider,
    type CatalogEntry
} from '../../utils/maccms-vod.js';

const BASE_URL = 'https://www.hongniuzy2.com';

// The catalog has no TMDB IDs. Match reviewed titles and seasons by catalog ID.
const entries = new Map<string, CatalogEntry>([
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
    ['tv:211288:2', { id: 98382, title: '寻踪者 第二季', year: '2024' }],
    [
        'movie:566525',
        { id: 66852, title: '尚气与十环传奇', year: '2021', movieLabel: '正片' }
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

import {
    MacCmsVodProvider,
    type CatalogEntry
} from '../../utils/maccms-vod.js';

const BASE_URL = 'https://api.maoyanapi.top';

const entries = new Map<string, CatalogEntry>([
    ['tv:213375:1', { id: 158229, title: '幻视任务', year: '2026' }],
    ['tv:244447:2', { id: 158658, title: '狩猎之妻第二季', year: '2026' }],
    [
        'tv:247718:1',
        { id: 149395, title: '黑帮领地 第一季 MobLand Season 1', year: '2025' }
    ],
    ['tv:247718:2', { id: 157940, title: '黑帮领地第二季', year: '2026' }],
    ['tv:248830:1', { id: 143979, title: '一杆入魂 Stick', year: '2025' }],
    ['tv:248830:2', { id: 158377, title: '一杆入魂第二季', year: '2026' }],
    ['tv:260458:2', { id: 157787, title: '成年人第二季', year: '2026' }],
    ['tv:291507:1', { id: 158456, title: '青春共体', year: '2026' }],
    [
        'movie:1368337',
        { id: 158476, title: '奥德赛', year: '2026', movieLabel: '正片' }
    ],
    [
        'movie:566525',
        {
            id: 148011,
            title: '尚气与十环传奇 Shang-Chi and the Legend of the Ten Rings',
            year: '2021',
            movieLabel: '正片'
        }
    ],
    [
        'movie:1137888',
        {
            id: 158715,
            title: '丢失的圣诞礼物',
            year: '2026',
            movieLabel: '正片'
        }
    ]
]);

export class MaoyanResourceProvider extends MacCmsVodProvider {
    readonly id = 'maoyanresource';
    readonly name = 'Maoyan Resource';
    readonly BASE_URL = BASE_URL;
    readonly enabled: boolean;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super(
            {
                url: `${BASE_URL}/api.php/provide/vod`,
                player: 'mym3u8',
                origins: ['https://play.maoyanplay.top'],
                entries
            },
            fetchImpl
        );
        this.enabled = environment.MAOYANRESOURCE_ENABLED === 'true';
    }
}

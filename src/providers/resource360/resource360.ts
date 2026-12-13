import {
    MacCmsVodProvider,
    type CatalogEntry
} from '../../utils/maccms-vod.js';

const BASE_URL = 'https://360zyzz.com';

const entries = new Map<string, CatalogEntry>([
    ['tv:211288:1', { id: 65522, title: '寻踪者 第一季', year: '2024' }],
    ['tv:211288:3', { id: 83177, title: '寻踪者第三季', year: '2025' }],
    ['tv:244447:1', { id: 82134, title: '狩猎之妻第一季', year: '2025' }],
    ['tv:244447:2', { id: 110591, title: '狩猎之妻第二季', year: '2026' }],
    ['tv:247718:1', { id: 73687, title: '黑帮领地', year: '2025' }],
    ['tv:247718:2', { id: 105828, title: '黑帮领地第二季', year: '2026' }],
    ['tv:248830:1', { id: 73983, title: '一杆入魂', year: '2025' }],
    ['tv:248830:2', { id: 109089, title: '一杆入魂第二季', year: '2026' }],
    [
        'movie:566525',
        {
            id: 20937,
            title: '尚气与十环传奇中英字幕',
            year: '2021',
            movieLabel: '尚气与十环传奇中英字幕'
        }
    ],
    [
        'movie:1137888',
        {
            id: 110995,
            title: '丢失的圣诞礼物',
            year: '2026',
            movieLabel: '正片'
        }
    ]
]);

export class Resource360Provider extends MacCmsVodProvider {
    readonly id = 'resource360';
    readonly name = '360 Resource';
    readonly BASE_URL = BASE_URL;
    readonly enabled: boolean;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super(
            {
                url: `${BASE_URL}/api.php/provide/vod`,
                player: '360zy',
                origins: [
                    'https://vod.guoluche.com',
                    'https://vod1.maowushi.com',
                    'https://vod.360zyx.vip'
                ],
                entries
            },
            fetchImpl
        );
        this.enabled = environment.RESOURCE360_ENABLED === 'true';
    }
}

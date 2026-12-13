import {
    MacCmsVodProvider,
    type CatalogEntry
} from '../../utils/maccms-vod.js';

const BASE_URL = 'https://iqiyizyapi.com';
const entries = new Map<string, CatalogEntry>([
    ['tv:244447:1', { id: 60658, title: '狩猎之妻第一季', year: '2025' }],
    ['tv:247718:1', { id: 49633, title: '黑帮领地', year: '2025' }],
    ['tv:247718:2', { id: 85256, title: '黑帮领地第二季', year: '2026' }],
    ['tv:248830:1', { id: 52262, title: '一杆入魂', year: '2025' }],
    ['tv:248830:2', { id: 87744, title: '一杆入魂第二季', year: '2026' }],
    [
        'movie:1137888',
        { id: 89219, title: '丢失的圣诞礼物', year: '2026', movieLabel: '正片' }
    ]
]);

export class IqyResourceProvider extends MacCmsVodProvider {
    readonly id = 'iqyresource';
    readonly name = 'IQY Resource';
    readonly BASE_URL = BASE_URL;
    readonly enabled: boolean;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super(
            {
                url: `${BASE_URL}/api.php/provide/vod`,
                player: 'iqym3u8',
                origins: ['https://play.ly166.com:65'],
                entries
            },
            fetchImpl
        );
        this.enabled = environment.IQYRESOURCE_ENABLED === 'true';
    }
}

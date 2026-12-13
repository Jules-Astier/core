import {
    MacCmsVodProvider,
    type CatalogEntry
} from '../../utils/maccms-vod.js';

const BASE_URL = 'https://cj.rycjapi.com';
const entries = new Map<string, CatalogEntry>([
    ['tv:244447:1', { id: 60649, title: '狩猎之妻第一季', year: '2025' }],
    [
        'movie:566525',
        {
            id: 12964,
            title: '尚气与十环传奇',
            year: '2021',
            movieLabel: 'HD中字'
        }
    ]
]);

export class RuyiProvider extends MacCmsVodProvider {
    readonly id = 'ruyi';
    readonly name = 'Ruyi';
    readonly BASE_URL = BASE_URL;
    readonly enabled: boolean;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super(
            {
                url: `${BASE_URL}/api.php/provide/vod`,
                player: 'rym3u8',
                origins: [
                    'https://cdn1.ryplay1.com',
                    'https://cdn7.ryplay7.com'
                ],
                entries
            },
            fetchImpl
        );
        this.enabled = environment.RUYI_ENABLED === 'true';
    }
}

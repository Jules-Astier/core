import {
    MacCmsVodProvider,
    type CatalogEntry
} from '../../utils/maccms-vod.js';

const BASE_URL = 'https://mujiziyuan00.com';

// Discovery is delivered by the same Muji CDN through Juliang's player.
const entries = new Map<string, CatalogEntry>([
    ['tv:63639:1', { id: 41670, title: '苍穹浩瀚 第一季', year: '2015' }],
    ['tv:63639:2', { id: 41691, title: '苍穹浩瀚 第二季', year: '2017' }],
    ['tv:63639:3', { id: 41700, title: '苍穹浩瀚 第三季', year: '2018' }],
    ['tv:63639:4', { id: 41675, title: '苍穹浩瀚 第四季', year: '2019' }],
    ['tv:63639:5', { id: 41620, title: '苍穹浩瀚 第五季', year: '2020' }],
    ['tv:63639:6', { id: 41683, title: '苍穹浩瀚 第六季', year: '2021' }],
    ['tv:247718:1', { id: 14943, title: '黑帮领地', year: '2025' }],
    [
        'movie:566525',
        { id: 9938, title: '尚气与十环传奇', year: '2021', movieLabel: '正片' }
    ]
]);

export class MujiProvider extends MacCmsVodProvider {
    readonly id = 'muji';
    readonly name = 'Muji';
    readonly BASE_URL = BASE_URL;
    readonly enabled: boolean;

    constructor({ fetch: fetchImpl = fetch, environment = process.env } = {}) {
        super(
            {
                url: `${BASE_URL}/api.php/provide/vod/`,
                player: 'mjzy',
                origins: ['https://mujizybf08.com'],
                entries,
                episodeLabelPattern: /^(\d{1,4})$/
            },
            fetchImpl
        );
        this.enabled = environment.MUJI_ENABLED === 'true';
    }
}

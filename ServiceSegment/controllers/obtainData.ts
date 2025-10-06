import fs from 'fs';
import axios from 'axios';

export default class ObtainData {
    sitecode: string;
    folder: string;
    segments: [];
    list: any;
    baseUrl: { segment: string; lists: string; headers: { Authorization: string; 'Content-Type': string } };
    config: {
        columns: string[];
        segment: { segmentKey: string };
        sort: string[];
        space: { s: number[] };
        period: { p1: { type: string; start: string; end: string }[] };
        options: { ignore_null_properties: boolean };
        'max-results': number;
        'page-num': number;
    };
    constructor() {
        this.sitecode = '#########';
        this.folder = './FILES';
        this.segments = [];
        this.list = {};
        this.baseUrl = {
            segment: 'https://#############',
            lists: 'https://#################',
            headers: {
                Authorization: 'Basic ############',
                'Content-Type': 'application/json',
            },
        };
        this.config = {
            columns: ['visitorcode'],
            segment: { segmentKey: '' },
            sort: ['visitorcode'],
            space: { s: [639980] },
            period: { p1: [{ type: 'D', start: '', end: '' }] },
            options: { ignore_null_properties: true },
            'max-results': 10000,
            'page-num': 1,
        };
    }

    async obtainSegments(url: string) {
        try {
            const { data } = await axios.get(`${url}`, {
                headers: this.baseUrl.headers,
            });

            return data.filter((elem: any) => elem.segmentKey.indexOf('######_') !== -1);
        } catch (error) {
            console.log('Error obtainSegments() ===>', error);
        }
    }

    async obtainLists(url: string, name: string, index: number = 1): Promise<any> {
        let date = new Date();
        let dateMinusOneday = new Date(date.getTime() - 24 * 60 * 60 * 1000);
        let currentDate = date.toISOString().split('T')[0];
        let yesterday = dateMinusOneday.toISOString().split('T')[0];

        this.config['page-num'] = index;
        this.config.segment.segmentKey = name;
        this.config.period.p1[0].start = yesterday;
        this.config.period.p1[0].end = currentDate;

        try {
            const { data } = await axios.post(`${url}`, this.config, {
                headers: this.baseUrl.headers,
            });

            if (data?.DataFeed?.Rows.length !== 0) {
                const dataRows = data?.DataFeed?.Rows;
                dataRows.forEach((element: any) => {
                    if (!this.list[`segments_${element.visitorcode}`]) {
                        this.list[`segments_${element.visitorcode}`] = {
                            [`${name}`]: true,
                        };
                    } else {
                        this.list[`segments_${element.visitorcode}`][`${name}`] = true;
                    }
                });

                return this.obtainLists(url, name, index + 1);
            }
            return this.list;
        } catch (error) {
            console.log('Error obtainList() ===>', error);
        }
    }

    async sendData(data: any) {
        try {
            const { status } = await axios.post(`https://###########?siteCode=${this.sitecode}&ttlHours=24`, data, {
                headers: {
                    'User-Agent': `#######/#######`,
                    'Content-Type': 'application/json',
                },
            });

            return status;
        } catch (error) {
            console.log('ERROR sendData() ==>', error);
        }
    }

    async sendAndDeleteFiles() {
        const files = fs.readdirSync(`${this.folder}/`);
        for await (const file of files) {
            const data = fs.readFileSync(`${this.folder}/${file}`, 'utf8');
            const result = await this.sendData(data);
            if (result === 204) fs.unlinkSync(`${this.folder}/${file}`);
        }
        if (!fs.readdirSync(`${this.folder}/`)) return;
        else this.sendAndDeleteFiles();
    }

    writeAndSplitDatas() {
        let data: any = {};
        let counter = 0;

        Object.keys(this.list).forEach((list, index) => {
            const bar = this.list[list];
            data[`${list}`] = bar;
            if (index % 9000 === 0) {
                fs.writeFileSync(`${this.folder}/list-${counter}.json`, JSON.stringify(data));
                data = {};
                counter++;
            }
        });
        fs.writeFileSync(`${this.folder}/list-${counter}.json`, JSON.stringify(data));
    }

    async init() {
        return new Promise<boolean>(async (resolve) => {
            if (!fs.existsSync(`${this.folder}/`)) fs.mkdirSync(`${this.folder}/`, { recursive: true });
            this.segments = await this.obtainSegments(this.baseUrl.segment);
            let objectSegment: any = {};
            objectSegment.segments = {};
            for await (const iterator of this.segments) {
                objectSegment.segments[`segments_${iterator['segmentKey']}`] = true;
                await this.obtainLists(this.baseUrl.lists, iterator['segmentKey']);
            }
            this.sendData(objectSegment);
            this.writeAndSplitDatas();
            this.sendAndDeleteFiles();
            resolve(true);
        });
    }
}

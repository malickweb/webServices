import axios from 'axios';
import crypto from 'crypto';

export default class FormatController {
    emailRegex: RegExp;
    data: any;
    dataArray: any;
    baseUrl: string;
    correspondenceTable: { [x: string]: string };
    arrayKey: any;

    constructor() {
        this.emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
        this.data = {};
        this.dataArray = [];
        this.baseUrl = 'https://api.#########.net/api/v2/contact';
        this.correspondenceTable = {
            email: '3',
            firstname: '1',
            lastname: '2',
            country: '14',
            phone: '15',
            'opt-in': '31',
            company: '18',
        };
        this.arrayKey = [];
    }

    stockData(data: { [x: string]: any }) {
        if (this.dataArray.find((email: any) => email === data.email)) return;
        let objectData: any = {};
        for (const key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                console.log(key);
                if (key !== 'sitecode' && key !== 'id' && key !== 'password') {
                    const element = data[key];
                    if (key === 'opt-in') objectData[`${this.correspondenceTable[key]}`] = element === 'true' ? 1 : 2;
                    else objectData[`${this.correspondenceTable[key]}`] = element;
                }
            }
        }
        objectData[`${this.correspondenceTable['company']}`] = '#########';
        this.dataArray.push(objectData);
        this.data[`${data.sitecode}`] = { key_id: 3, contacts: this.dataArray };
        this.sendData(this.data, data.sitecode, data.id, data.password);
    }
    async obtainToken(id: string, password: string) {
        const user = id;
        const secret = password;

        const getWsseHeader = (user: string, secret: string): string => {
            let nonce = crypto.randomBytes(16).toString('hex');
            let timestamp = new Date().toISOString();
            let digest = base64Sha1(nonce + timestamp + secret);

            return `UsernameToken Username="${user}", PasswordDigest="${digest}", Nonce="${nonce}", Created="${timestamp}"`;
        };

        const base64Sha1 = (str: string): string => {
            let hexDigest = crypto.createHash('sha1').update(str).digest('hex');
            return Buffer.from(hexDigest).toString('base64');
        };
        return getWsseHeader(user, secret);
    }
    newTrial(data: any, sitecode: string, errorNumber: number) {
        if (errorNumber === 4) return;
        setTimeout(() => {
            errorNumber++;
            this.sendData(data, sitecode, data.id, data.password, errorNumber);
        }, 5000);
    }
    async sendData(data: any, sitecode: string, id: string, password: string, errorNumber: number = 0) {
        this.dataArray = [];
        const datas = data;
        const sitecodeId = sitecode;

        const wsseHeader = await this.obtainToken(id, password);
        const options = {
            method: 'POST',
            url: this.baseUrl,
            headers: { 'Content-Type': 'application/json', 'X-WSSE': wsseHeader },
            data: data[`${sitecode}`],
        };

        try {
            const { status } = await axios.request(options);
            console.log('status', status);
        } catch (error) {
            this.newTrial(datas, sitecodeId, errorNumber);
        }
    }
}

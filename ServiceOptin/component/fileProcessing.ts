import fs from 'fs';
import readline from 'readline';
import axios from 'axios';

class FileProcessing {
    folder: { files: string; saves: string };
    dataLine!: any;
    dateString: any;
    isFirstLine: boolean;
    firstLine: string;
    currentFile: string;

    constructor() {
        this.folder = {
            files: './FILES/',
            saves: './FILES/SAVES/',
        };
        this.firstLine = `PROXY_ID;optinStatus;optinMail;timestamp_optinMail;optinTel;timestamp_optinTel`;
        this.isFirstLine = true;
        this.currentFile = 'export-0.csv';
    }
    async sendData(user: string, datas: { status: string }) {
        let config: any = {
            method: 'post',
            maxBodyLength: Infinity,
            url: 'https://##################',
            headers: {
                'User-Agent': `#############`,
                'Content-Type': 'application/json',
            },
            data: `{${JSON.stringify(user)}: ${JSON.stringify(datas)}}`,
        };

        try {
            await axios.request(config);
        } catch (error) {
            console.log('Error sendData() ===>', error);
        }
    }
    async obtainData(user: string) {
        try {
            return await axios.get(`https://################&key=${user}`, {
                headers: { 'User-Agent': `###############` },
            });
        } catch (error) {
            console.log('Error ObtainData() ===>', error);
        }
    }

    async readData(user: string, infoOptin: any = {}, date: { dateString: string; timeString: string }) {
        try {
            const response = await this.obtainData(user);

            if (!this.dataLine[`${user}`]) return { status: 'not_found' };
            if (infoOptin?.optin) return this.processData(user, infoOptin, date);
            if (response?.data?.status) return { status: response?.data?.status };

            return this.dataLine[`${user}`];
        } catch (error) {
            console.log('readData ==>', error);
        }
    }
    processData(user: string, infoOptin: { [x: string]: any }, dateString: { dateString: any; timeString: any }) {
        if (!fs.existsSync(`${this.folder.saves}`)) fs.mkdirSync(`${this.folder.saves}`, { recursive: true });

        let line = ``;
        let date = `${dateString.dateString} ${dateString.timeString}`;

        const optinStatus = infoOptin.optin;

        if (optinStatus === 'optin_mail' || optinStatus === 'optin_mailandtel') {
            line = optinStatus === 'optin_mail' ? `${user}; ${optinStatus}; yes; ${date}; no; null` : `${user}; ${optinStatus}; yes; ${date}; yes; ${date}`;
        } else if (optinStatus === 'optin_tel') {
            line = `${user}; ${optinStatus}; no; null; yes; ${date}`;
        } else {
            line = `${user}; ${optinStatus}; null; null; null; null`;
        }

        let files = fs.readdirSync(this.folder.saves);
        const stats = files.length !== 0 ? fs.statSync(`${this.folder.saves}${this.currentFile}`) : { size: 0 };
        const fileSizeInMegabytes = stats['size'] / 1000000.0;

        if (files.length !== 0) this.isFirstLine = false;
        if (fileSizeInMegabytes < 0.8) {
            this.currentFile = this.currentFile;
        } else {
            this.currentFile = this.currentFile.replace(/-([0-9]+).csv$/g, `-${files.length}.csv`);
            this.isFirstLine = true;
        }

        const data = this.isFirstLine ? `${this.firstLine}\n${line}` : `\n${line}`;

        fs.appendFile(`${this.folder.saves}/${this.currentFile}`, data, (err) => {
            if (err) throw err;
            this.isFirstLine = false;

            this.dataLine[`${user}`] = {
                status: optinStatus,
            };
        });

        this.sendData(user, { status: optinStatus });

        this.dataLine[`${user}`] = {
            status: optinStatus,
        };
        return this.dataLine[`${user}`];
    }
    async processLineByLine() {
        this.dataLine = {};
        let iCount: number = 0;
        fs.readdir(`${this.folder.files}`, (err, files) => {
            if (err) console.log(err);
            else {
                console.log('\nCurrent directory filenames:');
                console.log('FILES ', files);
                const fooBar = files.filter((file) => file.includes('.csv'));
                console.log('fooBar ', fooBar);
            }
        });
        const fileStream = fs.createReadStream(`${this.folder.files}.csv`);
        const rl = readline.createInterface({
            input: fileStream,
            crlfDelay: Infinity,
        });
        for await (const line of rl) {
            const lineData = line.split(';'),
                id = lineData[0] ? lineData[0] : '',
                status = lineData[1] ? lineData[1] : 'no_status';

            if (iCount !== 0) this.dataLine[`${id}`] = { status: status };
            ++iCount;
        }
    }
}
export default FileProcessing;

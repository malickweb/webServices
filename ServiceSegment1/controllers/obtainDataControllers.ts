import axios, { AxiosError } from 'axios';

import FilesControllers from './filesControllers';
const filesControllers = new FilesControllers();

class ObtainDataControllers {
    baseUrl: string;
    arrayKey = [{}];
    api_key: () => { [key: string]: string }[];
    infoClients: { [key: string]: { [key: string]: string } }[];
    data: { [key: string]: string } | [];
    globalData: any;

    constructor() {
        this.baseUrl = 'https://a.com/api/v2';
        this.arrayKey = [];
        this.infoClients = [];
        this.data = {};
        this.globalData = [];
        this.api_key = () => {
            const keys: string[] = Object.keys(process.env).filter((key) => key.match(/SI_/));
            keys.forEach((key) => {
                this.arrayKey.push({ id: key.replace(/SI_/g, ''), value: process.env[key] });
            });
            return this.arrayKey;
        };
    }
    async obtainData(index: number = 0, indexList = 0) {
        try {
            if (!Object.keys(this.infoClients[0])[index]) {
                return;
            }
            const sitecode: string = Object.keys(this.infoClients[0])[index];
            const apiKey = this.infoClients[0][sitecode].apiKey;
            const dataList = filesControllers.readFiles(sitecode, sitecode);
            const listId = JSON.parse(dataList)[indexList].list_id;
            const listName = JSON.parse(dataList)[indexList].list_name;
            const url = `${this.baseUrl}/group/${listId}/members/all?api_key=${apiKey}`;
            const response = await this.obtainDataFromApi(url);
            const list: [] = response ? (response.data ? (response.data ? (response.data.records ? response.data.records : []) : []) : []) : [];
            this.data = await filesControllers.formatData(listName, list);
            this.globalData.push(this.data);
            if (!JSON.parse(dataList)[indexList + 1]) {
                const dataFinal = await filesControllers.reformatData(this.globalData);
                filesControllers.writeFiles({ filename: `${sitecode}`, name: `${sitecode}-data`, data: dataFinal });
                console.log(` END ==> sitecode : ${sitecode}`);
                index++;
                indexList = 0;
                this.data = {};
                this.globalData = [];
            }
            setTimeout(() => {
                indexList++;
                this.obtainData(index, indexList);
            }, 1000);
        } catch (error) {
            const err = error as AxiosError;
            console.log(`ERROR callApi() ${err.response}`);
        }
    }

    async obtainList(data: { [key: string]: { [key: string]: string } }, index: number = 0): Promise<void> {
        try {
            if (!Object.keys(data)[index]) {
                this.obtainData();
                return;
            }
            const id = Object.keys(data)[index];

            const response = await this.obtainDataFromApi(data[Object.keys(data)[index]].urlLists);
            data[Object.keys(data)[index]].dataLists = response ? (response ? (response.data ? response.data : '') : '') : '';
            if (data[Object.keys(data)[index]].dataLists !== undefined) filesControllers.writeFiles({ filename: id, name: id, data: data[Object.keys(data)[index]].dataLists });

            index++;
            this.obtainList(data, index);
        } catch (error) {
            console.log(`ERROR ===> obtainList ==> ${error}`);
        }
    }
    async obtainDataFromApi(url: string): Promise<{ status: number; data: any } | undefined> {
        try {
            const config = {
                method: 'get',
                url: `${url}`,
            };
            const { status, data } = await axios(config);
            return { status: status, data: data };
        } catch (error) {
            console.log(`ERROR callApi() ${error}`);
        }
    }

    init(): void {
        try {
            const infoClient: { [key: string]: { [key: string]: string } } = {};
            this.infoClients = [];
            this.api_key().forEach((key) => {
                infoClient[key.id] = {
                    apiKey: key.value,
                    urlLists: `${this.baseUrl}/lists?api_key=${key.value}`,
                };
            });
            this.infoClients.push(infoClient);
            if (this.infoClients.length) this.obtainList(infoClient);
        } catch (error) {
            console.log(`ERROR ===> INIT ==> ${error}`);
        }
    }
}

export default ObtainDataControllers;

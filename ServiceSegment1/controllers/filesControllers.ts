import fs from 'fs';

class FilesControllers {
    filePath: string;
    data: { [key: string]: string };
    base64regex: RegExp;
    constructor() {
        this.filePath = './JSON';
        this.data = {};
        this.base64regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
    }
    static encodeBase64(data: string): string {
        return Buffer.from(data).toString('base64');
    }
    static decodeBase64(text: string): string {
        return Buffer.from(text, 'base64').toString('utf-8');
    }
    reformatData(data: []): Promise<[]> {
        return new Promise<[]>((resolve, _reject) => {
            try {
                const arrayData: any = [];
                const datas: { [key: string]: string } = {};

                data.forEach((elem: {}[]) => {
                    elem.forEach((elems: { [key: string]: string }): void => {
                        Object.keys(elems).forEach((email: {}): void => {
                            if (!datas[`${email}`]) {
                                datas[`${email}`] = elems[`${email}`];
                            } else {
                                const oldValue: string = datas[`${email}`];
                                datas[`${email}`] = oldValue + elems[`${email}`];
                            }
                        });
                    });
                });

                arrayData.push(datas);
                resolve(arrayData);
            } catch (error) {
                console.log(`reformatData() ===> ${error}`);
            }
        });
    }
    formatData(listName: string, data: []): Promise<[]> {
        return new Promise<[]>((resolve, _reject) => {
            try {
                const arrayData: any = [];
                const datas: { [key: string]: string } = {};
                data.forEach((elem: { [key: string]: string }) => {
                    const encodeData = elem?.email && !this.base64regex.test(elem.email) ? FilesControllers.encodeBase64(elem.email) : elem.email;
                    if (!datas[`${encodeData}`]) {
                        datas[`${encodeData}`] = listName + ';';
                    } else {
                        const oldValue = datas[`${encodeData}`];
                        datas[`${encodeData}`] = oldValue + listName + ';';
                    }
                });
                arrayData.push(datas);
                resolve(arrayData);
            } catch (error) {
                console.log(`formatData() ===> ${error} list ==> ${listName}`);
            }
        });
    }
    writeFiles({ filename, name, data }: { filename: string; name: string; data: any }): void {
        try {
            if (!fs.existsSync(`./JSON/`)) fs.mkdirSync(`./JSON/`, { recursive: true });
            if (!fs.existsSync(`./JSON/${filename}`)) fs.mkdirSync(`./JSON/${filename}`, { recursive: true });
            fs.writeFileSync(`./JSON/${filename}/${name}.json`, JSON.stringify(data));
        } catch (error) {
            const err: any = error;
            throw new Error(err);
        }
    }
    readFiles(folderName: string, fileName: string): any {
        try {
            const buffer = fs.existsSync(`${this.filePath}/${folderName}/${fileName}.json`) ? fs.readFileSync(`${this.filePath}/${folderName}/${fileName}.json`, 'utf8') : [];
            return buffer;
        } catch (error) {
            console.log(`ReadFiles ===> ${error}`);
        }
    }
}
export default FilesControllers;

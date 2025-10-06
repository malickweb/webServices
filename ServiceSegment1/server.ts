import fs from 'fs';
import dotenv from 'dotenv';
import express, { Application, Request, Response } from 'express';
import schedule from 'node-schedule';

import ObtainDataControllers from './controllers/obtainDataControllers';
import FilesControllers from './controllers/filesControllers';

const app: Application = express();

const k_emailRegex = new RegExp(/^[A-Za-z0-9_!#$%&'*+\/=?`{|}~^.-]+@[A-Za-z0-9.-]+$/, 'gm');

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
dotenv.config();

const obtainDataControllers = new ObtainDataControllers();

schedule.scheduleJob('00 06 * * *', () => {
    console.log(`[RETRY] ${new Date(Date.now())}`);
    obtainDataControllers.init();
});

class segment {
    filePath: string;
    constructor() {
        this.filePath = './JSON';
    }
    readFiles(sitecode: string, id: string) {
        try {
            const buffer = fs.existsSync(`${this.filePath}/${sitecode}/${sitecode}-data.json`) ? fs.readFileSync(`${this.filePath}/${sitecode}/${sitecode}-data.json`, 'utf8') : '[]';
            const datas = JSON.parse(buffer) ? (JSON.parse(buffer)[0] ? (JSON.parse(buffer)[0][`${id}`] ? JSON.parse(buffer)[0][`${id}`] : '[]') : '[]') : '[]';
            return datas;
        } catch (error) {
            console.log(`ReadFiles ===> ${error}`);
        }
    }
    readFilesList(sitecode: string) {
        try {
            const buffer = fs.existsSync(`${this.filePath}/${sitecode}/${sitecode}.json`) ? fs.readFileSync(`${this.filePath}/${sitecode}/${sitecode}.json`, 'utf8') : '[]';
            return JSON.parse(buffer);
        } catch (error) {
            console.log(`ReadFiles ===> ${error}`);
        }
    }
}

console.log('<=== WS START ===>');

app.set('view engine', 'ejs')
    .get('segment/index', async (request: Request, response: Response) => {
        try {
            response.setHeader('Content-Type', 'text/html; charset=utf-8');

            return response.status(200).render('src/index');
        } catch (error) {
            console.log(`Error GET ===> /segment/index : ${error}`);
            return response.status(400).end('<h1 style="text-align: center;">Error WS</h1>');
        }
    })
    .get('/segment/list/:clientName', async (request: Request, response: Response) => {
        try {
            const { clientName } = request.params;
            const apiKey: string = process.env[`SI_${clientName}`] ? (process.env[`SI_${clientName}`] as string) : '';

            if (apiKey === '') return response.status(400).end('<=== Error API_KEY ===>');

            const responseList = new segment().readFilesList(clientName);

            return response.status(200).send(responseList);
        } catch (error) {
            console.log(`Error GET ===> /list/:id : ${error}`);
            return response.status(400).end('<h1 style="text-align: center;">Error WS</h1>');
        }
    })
    //
    .get('/list?:sitecode', async (request: Request, response: Response) => {
        try {
            const sitecode = request.query.sitecode as string;

            if (!sitecode) return response.status(400).end('<h1 style="text-align: center;">Error List V1 </h1>');
            const apiKey: string = process.env[`SI_${sitecode}`] ? (process.env[`SI_${sitecode}`] as string) : '';

            if (apiKey === '') return response.status(400).end('<=== Error API_KEY ===>');

            const responseList = new segment().readFilesList(sitecode);

            return response.status(200).send(responseList);
        } catch (error) {
            console.log(`Error GET ===> /list/:id : ${error}`);
            return response.status(400).end('<h1 style="text-align: center;">Error WS</h1>');
        }
    })
    .get('/segmentList/:clientName', async (request: Request, response: Response) => {
        try {
            const { clientName } = request.params;
            const apiKey: string = process.env[`SI_${clientName}`] ? (process.env[`SI_${clientName}`] as string) : '';

            if (apiKey === '') return response.status(400).end('<=== Error API_KEY ===>');

            const responseList = new segment().readFilesList(clientName);

            return response.status(200).render('src/getList', { data: responseList, siteCode: clientName });
        } catch (error) {
            console.log(`Error GET ===> /list/:id : ${error}`);
            response.status(400).end('<h1 style="text-align: center;">Error WS</h1>');
        }
    })
    //
    .get('/segmentList', async (request: Request, response: Response) => {
        try {
            const sitecode = request.query.sitecode as string;

            const apiKey: string = process.env[`SI_${sitecode}`] ? (process.env[`SI_${sitecode}`] as string) : '';

            if (apiKey === '') return response.status(400).end('<=== Error API_KEY ===>');

            const responseList = new segment().readFilesList(sitecode);

            return response.status(200).render('src/getList', { data: responseList, siteCode: sitecode });
        } catch (error) {
            console.log(`Error GET ===> /list/:id : ${error}`);
            response.status(400).end('<h1 style="text-align: center;">Error WS</h1>');
        }
    })
    .get('/sitecode=:clientName&id=:id', async (request: Request, response: Response) => {
        try {
            const { clientName, id } = request.params;
            const apiKey: string = process.env[`SI_${clientName}`] ? (process.env[`SI_${clientName}`] as string) : '';

            if (!k_emailRegex.test(id)) return response.status(400).end('<=== Error EMAIL ===>');
            if (apiKey === '') return response.status(400).end('<=== Error API_KEY ===>');

            const encodeData = FilesControllers.encodeBase64(id);
            const responseList = new segment().readFiles(clientName, encodeData);

            return response.status(200).send(responseList);
        } catch (e: any) {
            response.status(400).end('<h1 style="text-align: center;">Error WS</h1>');
        }
    })
    //
    .get('/segment', async (request: Request, response: Response) => {
        try {
            const sitecode = request.query.sitecode as string;
            const id = request.query.id as string;
            const apiKey: string = process.env[`SI_${sitecode}`] ? (process.env[`SI_${sitecode}`] as string) : '';

            if (!k_emailRegex.test(id)) return response.status(400).end('<=== Error EMAIL ===>');
            if (apiKey === '') return response.status(400).end('<=== Error API_KEY ===>');

            const encodeData = FilesControllers.encodeBase64(id);
            const responseList = new segment().readFiles(sitecode, encodeData);

            return response.status(200).end(responseList);
        } catch (e: any) {
            response.status(400).end('<h1 style="text-align: center;">Error WS</h1>');
        }
    })
    .listen(process.env.PORT);

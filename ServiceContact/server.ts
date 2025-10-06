import dotenv from 'dotenv';
import express, { Application, Request, Response } from 'express';
import FormatController from './controllers/formatController';

const app: Application = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

dotenv.config();
const formatController = new FormatController();

console.log('<=== WS START ===>');

app.set('view engine', 'ejs')
    .get('/#########/#######/contact', async (request: Request, response: Response) => {
        try {
            const { sitecode, ...datas } = request.query as any;

            let objRequest: { [x: string]: any } = {};
            for (const key in request.query) {
                const query = request.query;
                if (Object.prototype.hasOwnProperty.call(query, key)) {
                    const element = query[key];
                    objRequest[`${key}`] = element;
                }
            }

            if (!sitecode || Object.keys(datas).length === 0) return response.status(400).end('ERROR ===> Add ===> Sitecode or list_Id or data empty');
            if (datas?.email && !formatController.emailRegex.test(datas?.email)) return response.status(400).end('ERROR ===> Add ===> Email Valid');
            objRequest.id = process.env[`SI_${sitecode}`] ? (process.env[`SI_${sitecode}`] as string) : '';
            objRequest.password = process.env[`PWD_${sitecode}`] ? (process.env[`PWD_${sitecode}`] as string) : '';
            if (!objRequest.id || !objRequest.password) return response.status(400).end('ERROR ===> Id or Password empty');
            formatController.stockData(objRequest);

            return response.status(200).end('####### ####### WS');
        } catch (error) {
            return response.status(400).end('<h1 style="text-align: center;">Error WS ####### ###### </h1>');
        }
    })
    .listen(process.env.PORT);

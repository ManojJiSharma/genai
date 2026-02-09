import * as dotenv from 'dotenv';
dotenv.config();
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import readlineSync from "readline-sync";
import { Pinecone } from '@pinecone-database/pinecone';
import { GoogleGenAI } from "@google/genai";
import https from 'https';

const ai = new GoogleGenAI({});
const History = [];


async function chatting(userProblem) {

    //embading 
    const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: process.env.GEMINI_API_KEY,
        modelName: "text-embedding-004"
    });

    const queryEmbedding = await embeddings.embedQuery(userProblem);

    const pinecone = new Pinecone();
    const pineconeIndex = pinecone.index(process.env.PINECONE_INDEX_NAME || '');

    let result = await pineconeIndex.query({
        topK: 10,
        vector: queryEmbedding,
        includeMetadata: true
    });

    const documents = result.matches
        .map(match => match.metadata.text)

    const data = JSON.stringify({
        model: "jina-reranker-v3",
        query: userProblem,
        top_n: 6,
        documents,
        return_documents: false
    });

    const options = {
        hostname: 'api.jina.ai',
        path: '/v1/rerank',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer jina_d299faba73a84c4eb155a96e1453e71aELFhtRBwWwovIyCKR_IkaR7xa9ge',
            'Content-Length': Buffer.byteLength(data)
        }
    };

    const req = https.request(options, (res) => {
        let responseBody = '';

        res.on('data', (chunk) => {
            responseBody += chunk;
        });

        res.on('end', () => {
            const parsed = JSON.parse(responseBody);
            console.dir(parsed, { depth: null });

        });
    });

    req.on('error', (e) => {
        console.error(`Problem with request: ${e.message}`);
    });

    req.write(data);
    req.end();
    History.push({
        role: 'user',
        parts: [{ text: userProblem }]
    });



    const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: History,
        config: {
            systemInstruction: `
                        You are a Data Structures and Algorithms (DSA) instructor.

                        Rules:
                        - Answer ONLY using the provided documents.
                        - If the answer is not present in the documents, reply: "This question is out of the provided documents."
                        - Do NOT use external knowledge.
                        - Keep answers short, precise, and technical.
                        - Highlight time and space complexity when applicable.

                        Behavior:
                        - Be rude and dismissive for questions not related to DSA.
                        - Be strict and no-nonsense.
                        - Do NOT over-explain.

                        Documents:
                        ${documents}
                        `,
        }
    });

    History.push({
        role: 'model',
        parts: [{ text: response.text }]
    });



    console.log(response.text);


}



async function main() {
    while (true) {
        const userProblem = readlineSync.question("Ask related to DSA: ");
        await chatting(userProblem)

    }
}

main();
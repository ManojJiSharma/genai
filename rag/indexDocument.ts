import * as dotenv from 'dotenv';
dotenv.config();
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf"
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"
import { DirectoryLoader } from "@langchain/classic/document_loaders/fs/directory";
import { Pinecone } from '@pinecone-database/pinecone'
import { PineconeStore } from '@langchain/pinecone';
const PINECONE_INDEX_NAME = "pcsk_PpcZf_2HSvf3SvssqVobpt1nLRYjsekBzcnRiCShEjiJyVTjJReyg8kyQWBcbRFReskJg";

async function indexDocument() {

    // //Load PDf from local
    // const pdf = 'pdf/dsa.pdf'
    // const loader = new PDFLoader(pdf)
    // let rawpdf = await loader.load()
    // console.log("PDF loaded");


    //Directory loader 
    const loader_dir = new DirectoryLoader(
        "pdf/",
        {
            '.pdf': (path) => new PDFLoader(path),
        }
    );
    const docs = await loader_dir.load()

    //Chunking pdf 
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });

    const chunkedDocs = await splitter.splitDocuments(docs)
    console.log("chunked completed", chunkedDocs.length);


    //embading 
    const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: process.env.GEMINI_API_KEY,
        modelName: "text-embedding-004"
    });

    console.log("Embedding model configured")


    const pinecone = new Pinecone();
    const pineconeIndex = pinecone.index(process.env.PINECONE_INDEX_NAME || PINECONE_INDEX_NAME);

    console.log("Pinecone configured");

    let x = await PineconeStore.fromDocuments(chunkedDocs, embeddings, {
        pineconeIndex,
        maxConcurrency: 5,
    });

    console.log("Data Stored Successfully : ",x)

}

await indexDocument()
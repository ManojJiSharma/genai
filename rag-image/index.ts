//phase 1: Load text + image
//Phase 2: chunk text (Don't do anything to image)
//Phase 3: convert to vector
//Phase 4: push to pinecone db

import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import readlineSync from 'readline-sync';
import * as fs from "node:fs";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { Document } from "@langchain/core/documents";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY! });

async function loadData() {

  //Text File laod 
  const file = fs.readFileSync('output/text/text.txt');
  console.log("data : ", file.length);

  //Load images here
  const imageFiles = fs.readdirSync('output/images/', { encoding: "base64" });

  let imageModels = [];
  for (let i = 0; i < imageFiles.length; i++) {
    const base64ImageFile = fs.readFileSync("path/to/small-sample.jpg", {
      encoding: "base64",
    });

    //Config for image
    const contents = [
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64ImageFile,
        }
      },
      { text: "Caption this image." },
    ];


    const imageModel = await ai.models.generateContent(
      {
        model: "gemini-1.5-flash",
        contents: contents,
      }
    );
    imageModels.push(imageModel)
  }

  //Chunk text
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });
  const texts = await splitter.createDocuments([file.toString()])



  //Config embadding
  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "text-embedding-004"
  });

  // Convert image responses to Document objects
  const imageDocs = imageModels.map((response) => 
    new Document({
      pageContent: response.text || "Image caption unavailable",
      metadata: { type: "image" }
    })
  );

  const allDocs = [...texts, ...imageDocs];


  //Config Pinecone
  const pinecone = new Pinecone();
  const pineconeIndex = pinecone.index(process.env.PINECONE_INDEX_NAME || "");

  //Push data to pincode
  await PineconeStore.fromDocuments(allDocs, embeddings, {
    pineconeIndex,
    maxConcurrency: 5,
  });


  console.log("Data Store Successfully");
}

loadData();
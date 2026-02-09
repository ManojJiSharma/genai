import readlineSync from 'readline-sync';
import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";

const ai = new GoogleGenAI({});




async function chatting(userProblam) {



}

function main() {
  
  const userProblam = readlineSync.question("Ask : ");
  chatting(userProblam);

};


main();
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";

import { db } from "./db.js";


export const checkpointer = new PostgresSaver(db);
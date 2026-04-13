import "dotenv/config";
import express from "express";
import { configureApp } from "./createApp.js";

const app = express();
configureApp(app);

export default app;

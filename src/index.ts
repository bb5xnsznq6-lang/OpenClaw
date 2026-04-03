#!/usr/bin/env node
import { Command } from "commander";
import { buildLoginCommand } from "./commands/models/auth/login";
import { buildStatusCommand } from "./commands/models/status";

const program = new Command();

program
  .name("openclaw")
  .description("OpenClaw – per-agent model auth management CLI")
  .version("0.1.0");

// openclaw models ...
const models = program.command("models").description("Model provider commands");

// openclaw models auth ...
const auth = models.command("auth").description("Authentication commands");
auth.addCommand(buildLoginCommand());

// openclaw models status ...
models.addCommand(buildStatusCommand());

program.parse(process.argv);

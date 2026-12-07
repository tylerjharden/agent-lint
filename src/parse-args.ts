import { GateError } from "./errors.js";
import type { CliArgs, Command, Format } from "./types.js";

const COMMANDS: readonly Command[] = ["complexity", "cognitive", "all"];

function isCommand(value: string): value is Command {
  return (COMMANDS as readonly string[]).includes(value);
}

function isFormat(value: string): value is Format {
  return value === "human" || value === "json" || value === "sarif";
}

function takeValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("-")) {
    throw new GateError(`Missing value for ${flag}`);
  }
  return value;
}

function parsePositiveInt(raw: string, flag: string): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new GateError(`${flag} must be a positive integer, got ${JSON.stringify(raw)}`);
  }
  return value;
}

function parseFormat(raw: string): Format {
  if (!isFormat(raw)) {
    throw new GateError(`Unknown format: ${raw} (expected human|json|sarif)`);
  }
  return raw;
}

type BooleanFlagSpec = {
  takesValue: false;
  apply: (args: CliArgs) => void;
};

type ValueFlagSpec = {
  takesValue: true;
  apply: (args: CliArgs, value: string) => void;
};

type FlagSpec = BooleanFlagSpec | ValueFlagSpec;

const HELP_FLAG: BooleanFlagSpec = {
  takesValue: false,
  apply: (args) => {
    args.help = true;
  },
};

const VERSION_FLAG: BooleanFlagSpec = {
  takesValue: false,
  apply: (args) => {
    args.version = true;
  },
};

const FLAG_SPECS: Record<string, FlagSpec> = {
  "--help": HELP_FLAG,
  "-h": HELP_FLAG,
  "--version": VERSION_FLAG,
  "-v": VERSION_FLAG,
  "--json": {
    takesValue: false,
    apply: (args) => {
      args.format = "json";
    },
  },
  "--sarif": {
    takesValue: false,
    apply: (args) => {
      args.format = "sarif";
    },
  },
  "--stdin": {
    takesValue: false,
    apply: (args) => {
      args.stdin = true;
    },
  },
  "--stdin-code": {
    takesValue: false,
    apply: (args) => {
      args.stdinCode = true;
    },
  },
  "--format": {
    takesValue: true,
    apply: (args, value) => {
      args.format = parseFormat(value);
    },
  },
  "--config": {
    takesValue: true,
    apply: (args, value) => {
      args.configPath = value;
    },
  },
  "--stdin-file-path": {
    takesValue: true,
    apply: (args, value) => {
      args.stdinFilePath = value;
    },
  },
  "--max-cyclomatic": {
    takesValue: true,
    apply: (args, value) => {
      args.maxCyclomatic = parsePositiveInt(value, "--max-cyclomatic");
    },
  },
  "--max-cognitive": {
    takesValue: true,
    apply: (args, value) => {
      args.maxCognitive = parsePositiveInt(value, "--max-cognitive");
    },
  },
};

function applyFlag(flag: string, argv: string[], index: number, args: CliArgs): number {
  const spec = FLAG_SPECS[flag];
  if (spec === undefined) {
    throw new GateError(`Unknown option: ${flag}`);
  }
  if (spec.takesValue) {
    spec.apply(args, takeValue(argv, index, flag));
    return 2;
  }
  spec.apply(args);
  return 1;
}

function consumePositionals(argv: string[]): { command: Command; rest: string[] } {
  const rest: string[] = [];
  let command: Command | undefined;
  let index = 0;
  while (index < argv.length) {
    const token = argv[index];
    if (token === undefined) {
      break;
    }
    if (token === "--") {
      rest.push(...argv.slice(index));
      break;
    }
    if (token.startsWith("-")) {
      const skip = FLAG_SPECS[token]?.takesValue ? 2 : 1;
      rest.push(...argv.slice(index, index + skip));
      index += skip;
      continue;
    }
    if (command === undefined && isCommand(token)) {
      command = token;
      index += 1;
      continue;
    }
    rest.push(token);
    index += 1;
  }
  return { command: command ?? "all", rest };
}

export function parseArgs(argv: string[]): CliArgs {
  const peeled = consumePositionals(argv);
  const args: CliArgs = {
    command: peeled.command,
    paths: [],
    format: "human",
    stdin: false,
    stdinCode: false,
    stdinFilePath: "stdin.ts",
    help: false,
    version: false,
  };

  let index = 0;
  const tokens = peeled.rest;
  while (index < tokens.length) {
    const token = tokens[index];
    if (token === undefined) {
      break;
    }
    if (token === "--") {
      args.paths.push(...tokens.slice(index + 1));
      break;
    }
    if (token.startsWith("-")) {
      index += applyFlag(token, tokens, index, args);
      continue;
    }
    args.paths.push(token);
    index += 1;
  }

  if (args.stdin && args.stdinCode) {
    throw new GateError("Use either --stdin (path list) or --stdin-code (source), not both");
  }

  return args;
}

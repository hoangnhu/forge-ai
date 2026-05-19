import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import type { CommandOptions, EditorTarget, ItemType, Scope } from '../types.js';
import { isDisabled } from '../utils/config.js';
import {
  EDITOR_CONFIGS,
  listItems,
  getAgentsDir,
  getCommandsDir,
  getSkillsDir,
  getClaudeDir,
  getCodexDir,
  getEditorDir,
} from '../utils/symlink.js';

const printHeader = (): void => {
  console.log('');
  console.log(chalk.cyan('════════════════════════════════════════'));
  console.log(chalk.cyan('   MoiCle - Installed Items'));
  console.log(chalk.cyan('════════════════════════════════════════'));
  console.log('');
};

const printItems = (
  items: ReturnType<typeof listItems>,
  label: string,
  type: ItemType
): void => {
  if (items.length === 0) {
    console.log(chalk.gray(`  No ${label} installed`));
    return;
  }

  for (const item of items) {
    const icon = item.isSymlink ? chalk.blue('→') : chalk.green('●');
    const cleanName = item.name.replace('.md', '').replace('.disabled', '');
    const isFileDisabled = item.name.endsWith('.disabled');
    const isConfigDisabled = isDisabled(type, cleanName);
    const itemDisabled = isFileDisabled || isConfigDisabled;

    const statusIcon = itemDisabled ? chalk.red('✗') : chalk.green('✓');
    const nameDisplay = itemDisabled ? chalk.gray(cleanName) : chalk.white(cleanName);

    if (item.isSymlink) {
      console.log(`  ${statusIcon} ${icon} ${nameDisplay} ${chalk.gray(`(${item.target})`)}`);
    } else {
      console.log(`  ${statusIcon} ${icon} ${nameDisplay}`);
    }
  }
};

const listScope = (scope: Scope): void => {
  const claudeDir = getClaudeDir(scope);
  const label =
    scope === 'global' ? 'Global (~/.claude/)' : `Project (${process.cwd()}/.claude/)`;

  console.log(chalk.cyan(`>>> ${label}`));
  console.log('');

  if (!fs.existsSync(claudeDir)) {
    console.log(chalk.gray('  Not installed'));
    console.log('');
    return;
  }

  console.log(chalk.yellow('  Agents:'));
  printItems(listItems(getAgentsDir(scope)), 'agents', 'agents');
  console.log('');

  if (scope === 'global') {
    console.log(chalk.yellow('  Commands:'));
    printItems(listItems(getCommandsDir(scope)), 'commands', 'commands');
    console.log('');
  }

  console.log(chalk.yellow('  Skills:'));
  printItems(listItems(getSkillsDir(scope)), 'skills', 'skills');
  console.log('');
};

const printPlainItems = (items: ReturnType<typeof listItems>, label: string): void => {
  if (items.length === 0) {
    console.log(chalk.gray(`  No ${label} installed`));
    return;
  }

  for (const item of items) {
    console.log(`  ${chalk.green('●')} ${chalk.white(item.name.replace('.mdc', '').replace('.md', '').replace('.disabled', ''))}`);
  }
};

const listCodexScope = (scope: Scope): void => {
  const codexDir = getCodexDir(scope);
  const label =
    scope === 'global' ? 'Global (~/.codex/)' : `Project (${process.cwd()}/.codex/)`;

  console.log(chalk.cyan(`>>> ${label}`));
  console.log('');

  if (!fs.existsSync(codexDir)) {
    console.log(chalk.gray('  Not installed'));
    console.log('');
    return;
  }

  console.log(chalk.yellow('  Architecture:'));
  printPlainItems(listItems(path.join(codexDir, 'architecture')), 'architecture docs');
  console.log('');

  console.log(chalk.yellow('  Skills:'));
  printPlainItems(listItems(path.join(codexDir, 'skills')), 'skills');
  console.log('');
};

const listEditorRulesScope = (target: EditorTarget, scope: Scope): void => {
  const config = EDITOR_CONFIGS[target];
  const targetDir = getEditorDir(target, scope);
  const label = scope === 'global'
    ? `Global (${config.globalDir.replace(process.env.HOME || process.env.USERPROFILE || '~', '~')}/)`
    : `Project (${path.relative(process.cwd(), targetDir)}/)`;

  console.log(chalk.cyan(`>>> ${config.name} - ${label}`));
  console.log('');

  if (!fs.existsSync(targetDir)) {
    console.log(chalk.gray('  Not installed'));
    console.log('');
    return;
  }

  const rulesDir = path.join(targetDir, 'rules');
  if (fs.existsSync(rulesDir)) {
    const ruleItems = listItems(rulesDir).filter((i) => i.name.startsWith('moicle-'));
    const agents = ruleItems.filter((i) => !i.name.startsWith('moicle-skill-') && !i.name.startsWith('moicle-cmd-'));
    const skills = ruleItems.filter((i) => i.name.startsWith('moicle-skill-'));
    const commands = ruleItems.filter((i) => i.name.startsWith('moicle-cmd-'));

    console.log(chalk.yellow('  Agents:'));
    printPlainItems(agents, 'agents');
    console.log('');

    console.log(chalk.yellow('  Skills:'));
    printPlainItems(skills, 'skills');
    console.log('');

    console.log(chalk.yellow('  Commands:'));
    printPlainItems(commands, 'commands');
    console.log('');
  }

  console.log(chalk.yellow('  Architecture:'));
  printPlainItems(listItems(path.join(targetDir, 'architecture')), 'architecture docs');
  console.log('');
};

export const listCommand = async (options: CommandOptions): Promise<void> => {
  printHeader();

  if (options.target === 'codex') {
    if (options.global) {
      listCodexScope('global');
    } else if (options.project) {
      listCodexScope('project');
    } else {
      listCodexScope('global');
      listCodexScope('project');
    }
    return;
  }

  if (options.target === 'cursor' || options.target === 'antigravity') {
    if (options.global) {
      listEditorRulesScope(options.target, 'global');
    } else if (options.project) {
      listEditorRulesScope(options.target, 'project');
    } else {
      listEditorRulesScope(options.target, 'global');
      listEditorRulesScope(options.target, 'project');
    }
    return;
  }

  if (options.global) {
    listScope('global');
  } else if (options.project) {
    listScope('project');
  } else {
    listScope('global');
    listScope('project');
  }

  console.log(chalk.gray('────────────────────────────────────────'));
  console.log(chalk.gray('Legend:'));
  console.log(chalk.green('  ✓') + chalk.gray(' Enabled'));
  console.log(chalk.red('  ✗') + chalk.gray(' Disabled'));
  console.log(chalk.blue('  →') + chalk.gray(' Symlink'));
  console.log(chalk.green('  ●') + chalk.gray(' Copied file'));
  console.log('');
};

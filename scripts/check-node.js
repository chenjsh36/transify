const requiredMajor = 20;
const current = process.versions.node;
const major = Number(String(current).split('.')[0]);

if (!Number.isFinite(major) || major < requiredMajor) {
  console.error(
    [
      `Node.js >= ${requiredMajor} is required.`,
      `Current: ${current}`,
      '',
      'Fix:',
      `- nvm use ${requiredMajor}`,
      `- or install Node ${requiredMajor}+ and retry`,
    ].join('\n')
  );
  process.exit(1);
}


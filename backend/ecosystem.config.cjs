module.exports = {
    apps: [
        {
            name: 'rebalance-api',
            cwd: __dirname,
            script: 'node',
            args: '--import tsx src/index.ts',
            instances: 1,
            exec_mode: 'fork',
            autorestart: true,
            watch: false,
            max_memory_restart: '512M',
            env: {
                NODE_ENV: 'production',
            },
        },
    ],
};

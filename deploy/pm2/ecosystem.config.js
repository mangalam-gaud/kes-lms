// PM2 Ecosystem Configuration
// Usage: pm2 start deploy/pm2/ecosystem.config.js --env production

module.exports = {
  apps: [
    {
      name: 'kes-lms-backend',
      cwd: '/opt/kes-lms/backend',
      script: 'dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'development',
        PORT: 5000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      // Auto restart on crash
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      // Memory monitoring
      max_memory_restart: '1G',
      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/opt/kes-lms/logs/pm2/backend-error.log',
      out_file: '/opt/kes-lms/logs/pm2/backend-out.log',
      merge_logs: true,
      // Watch for file changes (development only)
      watch: process.env.NODE_ENV !== 'production',
      // Graceful shutdown
      kill_timeout: 10000,
      listen_timeout: 8000,
      // Health check
      health_check_url: '/health',
      health_check_interval: 30000,
    },
  ],
};

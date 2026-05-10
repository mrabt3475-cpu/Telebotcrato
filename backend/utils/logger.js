const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../logs');

// Create logs directory if it doesn't exist
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

class Logger {
  constructor(filename) {
    this.filename = filename;
    this.filepath = path.join(logsDir, `${filename}-${new Date().toISOString().split('T')[0]}.log`);
  }

  write(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...(data && { data })
    };

    const logString = JSON.stringify(logEntry) + '\n';
    fs.appendFileSync(this.filepath, logString);

    // Also log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[${level}] ${message}`, data || '');
    }
  }

  info(message, data) {
    this.write('INFO', message, data);
  }

  error(message, data) {
    this.write('ERROR', message, data);
  }

  warn(message, data) {
    this.write('WARN', message, data);
  }

  debug(message, data) {
    this.write('DEBUG', message, data);
  }
}

module.exports = Logger;
const { androidConfig } = require('./build-config.cjs');

module.exports = () => androidConfig(process.env);

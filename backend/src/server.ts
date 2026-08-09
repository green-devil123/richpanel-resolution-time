import { createApp } from './app';
import { config } from './config/env';

const app = createApp();

app.listen(config.port, () => {
  console.log(`Richpanel backend listening on port ${config.port} (${config.nodeEnv})`);
});

#!/bin/bash
if pgrep -f "node /home/coder/pipeline-app/server.js" > /dev/null 2>&1; then
  echo "Pipeline already running (pid $(pgrep -f 'node /home/coder/pipeline-app/server.js'))"
else
  cd /home/coder/pipeline-app
  nohup /usr/local/nvm/versions/node/v22.19.0/bin/node server.js >> /tmp/pipeline.log 2>&1 &
  sleep 1
  echo "Pipeline started (pid $!)"
fi

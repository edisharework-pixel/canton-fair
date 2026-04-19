#!/bin/bash
echo ""
echo "  Canton Sourcer 서버를 시작합니다..."
echo ""

cd "$(dirname "$0")"

# node_modules 없으면 설치
if [ ! -d "node_modules" ]; then
  echo "  패키지 설치 중..."
  npm install
  echo ""
fi

# 서버 시작
node server.js

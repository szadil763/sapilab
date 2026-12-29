#!/usr/bin/env bash
# Confere o programa do ESP32 no computador, com um Arduino de mentira.
set -e; cd "$(dirname "$0")"; t=$(mktemp -d)
g++ -std=c++17 -Wall -Ifalso firmware.cpp -x c++ -o "$t/fw"; "$t/fw"
"$t/fw" tabela > "$t/a"
node -e 'const M=require("../js/motor.js"),l=require("fs").readFileSync(process.argv[1],"utf8").trim().split("\n");let p=0;for(const s of l){const[n,t,...a]=s.split(" ");M.angulos(n,+t,3,1).forEach((v,k)=>{p=Math.max(p,Math.abs(v-a[k]))})}if(p>0.02){console.error("ângulos diferentes",p);process.exit(1)}console.log(l.length+" posições iguais no app e no robô")' "$t/a"

set -e
R=/home/claude/myspace; D=$R/dist
rm -rf $D && mkdir -p $D
cat $R/src/0*.js > $D/app.js
cp $R/src/README.md $R/src/index.html $R/src/manifest.webmanifest $R/src/sw.js $D/
cp $R/node_modules/sql.js/dist/sql-wasm.js $R/node_modules/sql.js/dist/sql-wasm.wasm $R/node_modules/sql.js/dist/sql-asm.js $D/
python3 $R/tools/icon.py $D
node --check $D/app.js && echo BUILD_OK
ls -la $D

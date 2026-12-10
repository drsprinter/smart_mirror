# Mirror / Gesture Lab
GitHub Pages用の静的Webアプリ。HTML/CSS/JavaScriptのみ。ビルド不要。

## 公開
1. GitHubでリポジトリを作成。
2. このフォルダ内の index.html、app.js、.nojekyll をリポジトリのルートへアップロード。
3. Settings > Pages > Build and deployment から Deploy from a branch、main / (root) を指定して保存。
4. 発行されたHTTPSのURLをPCまたはスマートフォンで開き、「カメラを起動」を押して許可する。

## 動作
顔を約0.55秒検出 → Hello! → 手を振る → パー → グー → ピース → 完了。
手を振る認識は開いた手の左右移動の方向反転を追跡する簡易方式。
個人識別は行わない。カメラ映像の外部送信は行わず、MediaPipeのモデル・WASMをCDNから取得するためネット接続が必要。
Safari/Chromeなどの最新ブラウザを想定。実機・カメラ許可・音声合成環境に依存する。音声が聞こえない場合は音声ボタンを一度OFF→ONにし、端末の音量も確認。
ローカル試験: python3 -m http.server 8000 をフォルダ内で実行し PC で http://localhost:8000 を開く。

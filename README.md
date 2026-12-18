# FURU Voice Lens

**Compare two recordings of different sentences. / 違う台詞を話す、ふたつの声を比べる。**

> [!WARNING]
> **AI estimates can be wrong. Similarity is not the probability that the recordings belong to the same person.**<br>
> **AIによる推定で、誤判定の可能性があります。類似度は本人である確率ではありません。**

[![Source ZIP / ソースZIPを取得](docs/img/app.svg)](https://github.com/FURUYAN1234/furu-voice-lens/archive/refs/heads/main.zip) · [GitHub repository / GitHubリポジトリ](https://github.com/FURUYAN1234/furu-voice-lens)
[![Live demo / Webデモで試す](docs/img/demo.svg)](https://furuyan1234.github.io/furu-voice-lens/)
[![Read on note / noteで読む](docs/img/note.svg)](https://note.com/happy_duck780/n/n500688eb2cb5)
[![User guide PDF / アプリ操作マニュアル](docs/img/guide.svg)](https://furuyan1234.github.io/furu-voice-lens/VoiceLens-Guide.pdf)
[![Web API setup PDF / Web版 API設定マニュアル](docs/img/web-api.svg)](https://furuyan1234.github.io/furu-voice-lens/VoiceLens-Web-API.pdf)
[![Windows API setup PDF / Windows版 API設定マニュアル](docs/img/windows-api.svg)](https://furuyan1234.github.io/furu-voice-lens/VoiceLens-API.pdf)
[![Skill ZIP / スキルを入手](docs/img/skill.svg)](https://furuyan1234.github.io/furu-voice-lens/furu-voice-lens-skill.zip)

[![Watch on YouTube / 全機能ガイドを再生（3:57）](docs/img/youtube-guide.svg)](https://www.youtube.com/watch?v=Z3VLGdm0nF0)

![Two microphones, two waveforms / ふたつのマイクと波形](docs/img/cover.png)

## Start with two sentences / まずは二つの台詞で試す

In the web demo, first open **API設定** and connect to GPT-6.3 Astra with your OpenAI API key. Analysis sends both recordings to OpenAI and incurs charges. Select **サンプルで試す** and **同じ声を比較**. A reads about morning light and B gives directions to a library. Play them in turn, then start the analysis. / Web版は最初に「API設定」でご自身のOpenAI APIキーを入力し、「Astraに接続する」を押します。解析時に音声2本をOpenAIに送信し、API利用料がかかります。「サンプルで試す」から「同じ声を比較」を選びます。Aは朝の光、Bは図書館への道順を読み上げます。交互に再生してから「解析を開始」を押してください。

![Sample selection / サンプル選択](docs/img/samples.png)

| Demo pair / 合成音声の組み合わせ | CAM++ | ERes2NetV2 | Observed outcome / この例の判定 |
|---|---:|---:|---|
| F01 & F01, different sentences / 同じ音声モデルで別の台詞 | 0.948 | 0.927 | Similar / 同じ話者寄り |
| F01 & M001, different sentences / 別の音声モデルで別の台詞 | 0.334 | 0.376 | Dissimilar / 別の話者寄り |

These are two reproducible examples with synthesized voices. They do not measure accuracy on people. / これは同梱した合成音声2組での動作例です。人間の声で正答率を測った数字ではありません。

![Result and scores / 判定、注意書き、二つのスコア](docs/img/astra-result.png)

## Choose how to run it / 利用方法を選ぶ

| Route / 使い方 | Setup / 準備 | Processing / 処理 |
|---|---|---|
| Browser demo / Webデモ | Open the demo and allow roughly 110 MB for the first analysis. / 初回解析時にモデルなど約110 MBを取得します。 | Astra is required. Your API key and paid API access are needed. / Astraへの接続が必須です。ご自身のOpenAI APIキーと利用可能な残高が必要です。 |
| Windows / Windows版 | Extract the source ZIP, run `python -X utf8 release.py` and open **VoiceLens/start_app.bat**. / ソースZIPを展開し、`python -X utf8 release.py` で構築して **VoiceLens/start_app.bat** を開きます。 | Local comparison plus optional paid speech analysis. / ローカル照合と、任意の有料APIによる発話分析。 |
| AI assistant / AIアシスタント | Run **Setup-MCP.cmd** and connect from the application. / **Setup-MCP.cmd** を実行してアプリから接続します。 | Local by default. Each upload needs explicit opt-in. / 既定では端末内のみ。外部送信はその都度明示指定します。 |

**On Windows, both the eight additional trials and Astra are initially checked. If the API is connected, pressing Analyze sends both recordings to OpenAI and incurs usage charges.** / **Windows版では精密検証とAstraが初期状態でオンです。API接続済みで「解析を開始」を押すと、2本の音声をOpenAIへ送信し、利用料が発生します。**

On Windows, for local comparison, clear the Astra checkbox before starting. Without credentials, only local results are available. / Windows版で音声を外部送信したくない場合は、解析前にAstraのチェックを外します。API未接続時はローカル照合のみ利用できます。

### Windows setup and updates / Windowsでの導入と更新

1. Use Node.js 22 or newer and a recent Chrome. The launcher can install a verified, app-local copy of Node.js with your consent. / Node.js 22以上と新しいChromeを推奨します。Node.jsがない場合は起動時に確認が表示され、同意するとアプリ専用のものを導入します。
2. With Python 3.10 or newer, run `python -X utf8 release.py` in the folder extracted from the source ZIP. Open **VoiceLens/start_app.bat** to start the local server and open the browser. If you already have a packaged `VoiceLens-Windows.zip`, fully extract it and run its **start_app.bat**. **Setup.cmd** is an optional file check. / Python 3.10以上を用意し、ソースZIPを展開したフォルダーで `python -X utf8 release.py` を実行します。**VoiceLens/start_app.bat** を開くとローカルサーバーが起動し、ブラウザーに画面が表示されます。既に `VoiceLens-Windows.zip` をお持ちの場合は、全体を展開して同梱の **start_app.bat** を実行します。**Setup.cmd** によるファイル検査は任意です。
3. Stop the server with Ctrl+C before updating. Place the new release contents directly under `update/` with `manifest.json` at the top. Run **Update.cmd** and review the prompts. / 更新前にCtrl+Cで終了します。新しい配布版の `manifest.json` が `update/` 直下に来るよう中身を展開します。**Update.cmd** を実行し、Node.jsとアプリの更新内容を確認します。
4. The updater checks the local package and backs up the prior version. To prepare an update, download the [current source ZIP / 最新ソースZIP](https://github.com/FURUYAN1234/furu-voice-lens/archive/refs/heads/main.zip) and run `python -X utf8 release.py` in a fresh extraction. Its `VoiceLens-Windows.zip` contains the files for step 3. / 更新処理は手元のファイルを検査し、旧版を退避します。更新用には最新のソースZIPを新しいフォルダーに展開し、`python -X utf8 release.py` を実行します。生成された `VoiceLens-Windows.zip` の中身を手順3で使います。

### Input and playback / 音声の入力と再生

Use one speaker per clip, ideally 5–15 seconds of normal speech. Each file must be at most 60 seconds and 40 MB. Browser codec support varies. / 1本に1人、静かな場所で5〜15秒ほどの普段の声を用意してください。上限は各60秒、40 MBです。対応形式はブラウザーにも依存します。

Drag two files together or drop them individually. You can also record from the microphone. Play, pause, seek and rewind before comparing. / WAV、MP3、M4A、FLAC、WebMなどを、1本ずつ、または2本まとめてドロップします。マイクの録音・停止にも対応します。再生と一時停止、波形やスライダーでの移動、先頭への戻りで確認します。

![Audio inputs and playback / 音声の入力と再生](docs/img/loaded.png)

## What the scores measure / スコアの仕組み

Silero VAD detects speech in 512-sample blocks at 16 kHz. For each encoder, the app combines unit-normalized speech embeddings and normalizes the sum. / Silero VADで16 kHzの音声を512サンプル、約32ミリ秒ずつ調べます。各モデルで発話区間の特徴ベクトルを正規化し、合計をもう一度正規化します。

$$
u_i=\frac{x_i}{\lVert x_i\rVert_2},\qquad
v=\frac{\sum_i u_i}{\lVert\sum_i u_i\rVert_2},\qquad
s=v_A^\mathsf{T}v_B.
$$

Cosine similarity ranges from −1 to 1. The two models use their own embedding spaces. The app compares their decisions without averaging their scores. / コサイン類似度の範囲は−1〜1です。モデルごとに特徴空間が異なるため、それぞれの判定方向を確認します。表示値を平均して本人確率にはできません。

| Conditions / 暫定条件 | Interpretation / 読み方 |
|---|---|
| Both ≥ 0.630 / 両方とも0.630以上 | Similar, subject to quality checks / 品質検査を通れば同じ話者寄り |
| Both ≤ 0.450 / 両方とも0.450以下 | Dissimilar, subject to quality checks / 品質検査を通れば別の話者寄り |
| Other combinations or unstable evidence / 中間域・不一致・不安定 | Inconclusive / 判定保留 |

The display can withhold judgment for repeated input, less than 1.5 seconds of speech, heavy clipping or inconsistent segments. Compare single-speaker recordings under similar conditions before retrying. / 同一データの重複、発話が1.5秒未満、強い音割れ、区間ごとの特徴が不安定な場合も判定を保留します。1人だけが話す区間を選び、録音条件をそろえて試してください。

![Spectrum and timing / スペクトル、時間と解析状況](docs/img/astra-running.png)

### Eight additional trials / 精密検証の追加8試験

Four changes are applied separately to A and B. Each trial repeats speech detection and comparison locally. / AとBの片方だけに4種類の変化を加え、発話検出から照合までをPC内でやり直します。

| Input / 音声 | Change / 加工 | CAM++ | ERes2NetV2 |
|---|---|---:|---:|
| A | Gain / 音量 · 音量 −12 dB | 0.337 | 0.380 |
| B | Gain / 音量 · 音量 −12 dB | 0.333 | 0.368 |
| A | Band limit / 帯域制限 · 通話帯域の近似 | 0.326 | 0.360 |
| B | Band limit / 帯域制限 · 通話帯域の近似 | 0.335 | 0.375 |
| A | Noise / 雑音 · 雑音 ＋15 dB S/N | 0.235 | 0.255 |
| B | Noise / 雑音 · 雑音 ＋15 dB S/N | 0.296 | 0.340 |
| A | Reflections / 反射音 · 残響の近似 | 0.287 | 0.383 |
| B | Reflections / 反射音 · 残響の近似 | 0.324 | 0.322 |


$$
R=\frac{1}{8}\sum_{j=1}^{8}\mathbf{1}[d_j=d_0]
$$

Eight matching decisions mean that this test did not change the outcome. Even a stable result can be wrong. A changed decision triggers a hold. / 8件一致は今回の変化で元の判定が変わらなかったという意味です。安定していても誤判定は起こります。1件でも判定が変われば保留にします。発話不足や強い音割れでは試験を省略します。

![Trial details / 録音品質と試験別の結果](docs/img/other-evidence.png)

## Astra and privacy / Astraとプライバシー

**Web demo / Web版** — Open **API設定**, enter your own OpenAI API key and select **Astraに接続する**. The check sends no audio. The app requests GPT-6.3 Astra independently of your ChatGPT selection. Astra is required for every analysis. Analyze sends both recordings directly to OpenAI and uses your API balance. Disconnect or reload to clear the key from tab memory. If Astra fails, the web demo withholds the verdict and report. Check your usage before retrying.

Web版は「API設定」でご自身のOpenAI APIキーを入力し、「Astraに接続する」を押します。接続確認時に音声は送りません。ChatGPTの選択にかかわらずアプリがGPT-6.3 Astraを指定します。Web版では毎回Astraを使います。解析すると音声2本がOpenAIに直接送信され、API利用料がかかります。キーはタブのメモリだけで扱い、接続解除または再読み込みで消去します。Astra分析の失敗時には判定やレポートを表示しません。再試行前に利用履歴をご確認ください。

<img src="docs/img/web-api.png" width="340" alt="Web API settings / Web版のAPI設定">

**Windows** — Use **API設定** to verify the connection. The dialog closes and **●●●** appears when registered. The local server keeps the key in memory until disconnection or shutdown. / 「API設定」で接続を確認します。登録すると窓が閉じ、**●●●** が表示されます。キーはサーバーのメモリに保持し、接続解除またはサーバー終了で消えます。再読み込みだけではサーバーは終了しません。

GPT-6.3 Astra reports 11 observations per recording, including short excerpts, articulation, timing, pitch movement, dynamics, timbre, breath, hesitation, speaking impression, environment and uncertainty. / GPT-6.3 Astraは発話の抜粋、発音、速さと間、抑揚、声量、音色、息継ぎ、言い直し、話し方の印象、収録環境、確かさの11項目を音声別に整理します。

For Astra analysis, the client sends both 16 kHz mono WAV clips in one API request. Additional trials stay local. Astra does not decide the speaker match. / Astra分析では2本を16 kHzモノラルWAVにし、1回のAPIリクエストで送信します。追加試験の加工音声は送りません。話者照合は2つの専用モデルが担当します。

![Side-by-side speech analysis / 発話分析を左右で比較](docs/img/astra-panel.png)

Only use recordings you have permission to analyze and, if applicable, upload. No liveness, spoof detection, medical diagnosis, personality assessment or identification is provided. / 分析と、必要な場合は外部送信にも同意を得た音声を使ってください。生体確認、偽造検出、医療診断、性格判定、人物特定には使えません。

### Save a report / レポートを保存する

Use **図表付きPDFを保存** for a printable report with charts, or **JSONで保存** for structured data. Both buttons are directly below the two scores. **＋ 詳細を開く** shows recording quality, segment comparisons and individual trials. From the end of the Astra table, **判定結果・保存へ戻る ↑** returns to the same controls.

The image-based PDF has no searchable text. Both formats include the decision and its reasons, model scores, quality measures and available trial results. Neither includes the recordings, input filenames, voice embeddings or API keys. After each successful Astra analysis, the report includes observations and speech excerpts by default. Clear **発話の抜粋も含める** to omit excerpts, or clear **Astraの分析文を含める** to omit both. Review all text for identifying details before sharing.

判定結果のスコア直下にある「図表付きPDFを保存」で、判定理由やモデル別のスコア、録音品質、区間ごとの比較、実施した精密検証の結果をまとめて保存できます。PDFは画像形式で、文字検索はできません。数値を集計する場合は、隣の「JSONで保存」を使います。「＋ 詳細を開く」で各試験の内訳を確認できます。Astraの表を読み終えたら「判定結果・保存へ戻る ↑」で同じ保存欄に戻れます。

どちらにも録音、元のファイル名、声紋ベクトル、APIキーは入りません。Astraの分析に成功すると、毎回「Astraの分析文を含める」と「発話の抜粋も含める」がオンになります。引用を残したくない場合は抜粋を外します。分析文を外すと抜粋も除かれます。所見にも名前や会話の内容が含まれることがあります。共有前に必ず内容を確認してください。

## MCP and skill / MCPとスキル

Start the Windows app, run `Setup-MCP.cmd` once, then click **MCP接続**. Register the stdio server in your AI client with the correct local path. Click **MCP切断** to block new comparisons. / Windows版を起動し、初回は `Setup-MCP.cmd` を実行して「MCP接続」を押します。AIクライアントのstdio設定で下記のパスを実際の配置先に変えてください。「MCP切断」を押すと新規の照合を受け付けなくなります。

```json
{"mcpServers":{"voice-lens":{"command":"node","args":["C:/Apps/VoiceLens/mcp/service.mjs"]}}}
```

| Tool / ツール | Purpose / 用途 |
|---|---|
| `voice_lens_status` | Check `mcpConnected`, formats and API readiness. / 接続状態、対応形式、APIの利用可否を確認。 |
| `voice_lens_sample` | Pick `same` or `different`. / 同じ声と異なる声の合成例で動作確認。 |
| `voice_lens_compare` | Name two files directly inside `input`. / `input` 直下の2ファイルを指定。 |

```json
{"audioA":"a.wav","audioB":"b.wav","thorough":true,"astra":"off"}
```

The default runs eight trials. To enable paid speech analysis through MCP, authorize both recordings and use `send-both-to-openai` for `astra`. / 精密検証は既定でオンです。MCPから発話分析を使う場合は、2本の送信と課金に同意した場合に限り `astra` に `send-both-to-openai` を指定します。

Select **スキル ↓**, unzip the folder into your assistant’s skills directory and reload its skill list. / 「スキル ↓」でZIPを保存・展開し、`furu-voice-lens` フォルダーを対応クライアントのスキル保存先へ入れて一覧を更新します。

## Build and verify / ソースからの構築と確認

Use Python 3.10+ from a clean source archive. Run the following in the project root. / Python 3.10以上で、新しく展開したソースのルートから実行します。

```powershell
python -X utf8 release.py
python -X utf8 demo.py
.\VoiceLens\start_app.bat
```

The output ZIP is `VoiceLens-Windows.zip`. The browser demo uses `index.html` and the adjacent model and runtime files. / 生成される配布物は `VoiceLens-Windows.zip` です。Webデモは `index.html` と同梱のモデルおよび実行ファイルを読み込みます。

## Licenses and technical notes / ライセンス・技術資料

© 2026 FURU. See [LICENSE](LICENSE). The original code and documentation remain under the author's copyright. / 独自部分の著作権は作者に帰属します。第三者の素材はそれぞれの条件に従います。

[3D-Speaker models](3d.txt) · [Silero VAD](silero.txt) · [ONNX Runtime](ort.txt) · [Third-party notices / 第三者表記](notices.txt) · [Open JTalk demo voices / 合成音声の出典](samples.txt)

[Technical paper / 技術資料（English）](docs/technical-en.md) · [Technical paper / 技術資料（日本語）](docs/technical-ja.md)

## All apps and workflows / アプリ・ワークフロー一覧

[Collection guide / 総合紹介](https://note.com/happy_duck780/n/nbdf826604ce7)

| App / 名称 | What it does / 用途 | Code and articles / 配布元と記事 |
|---|---|---|
| Super FURU AI 4-koma System / Super FURU AI 4コマシステム | AI 4-panel manga generation / AI 4コマ漫画生成 | [nano-banana-pro](https://github.com/FURUYAN1234/nano-banana-pro) · [Guide / 解説](https://note.com/happy_duck780/n/ndf063558c1f5) |
| Story Maker | Story and plot generation / 物語・プロット生成 | [story-maker](https://github.com/FURUYAN1234/story-maker) · [Guide / 解説](https://note.com/happy_duck780/n/nd3d972922868) |
| AI Character Sheet Maker / AIキャラクターシートメーカー | Character reference generation / キャラクター資料生成 | [character-sheet-maker](https://github.com/FURUYAN1234/character-sheet-maker) · [Guide / 解説](https://note.com/happy_duck780/n/neccbebd7d957) |
| AI Comic Translation Tool / AI漫画翻訳ツール | Manga translation and regeneration / 漫画翻訳・再生成 | [comic-translation](https://github.com/FURUYAN1234/comic-translation) · [Guide / 解説](https://note.com/happy_duck780/n/ne462dfc55ec8) |
| 360° AI Panorama Generator / 360度AIパノラマ生成ツール | 360-degree background generation / 360度背景生成 | [panoforge](https://github.com/FURUYAN1234/panoforge) · [Guide / 解説](https://note.com/happy_duck780/n/nb53b121fef88) |
| AI Voice Comic Maker / AI音声コミックメーカー | Voice comic video generation / フルボイス動画化 | [ai-voice-comic-maker](https://github.com/FURUYAN1234/ai-voice-comic-maker) · [Guide / 解説](https://note.com/happy_duck780/n/ndc6533c1512f) |
| Monogatari Buzz Maker / 物語バズメーカー | Trend research and creative planning / トレンド調査・創作企画 | [viral-radar](https://github.com/FURUYAN1234/viral-radar) · [Guide / 解説](https://note.com/happy_duck780/n/ncc593101d77f) |
| Narration Video Maker / ナレーション動画メーカー | Video generation with narration, subtitles, and BGM / ナレーション・字幕・BGM付き動画生成 | [gemini-narration-studio](https://github.com/FURUYAN1234/gemini-narration-studio) · [Guide / 解説](https://note.com/happy_duck780/n/n97d49c1c98b1) |
| AI Image Bridge / クリスタ用AI画像編集プラグイン | Edit CLIP STUDIO PAINT layers with AI / クリスタのレイヤーをAIで編集 | [GitHub](https://github.com/FURUYAN1234/ai-image-bridge) · [Guide / 解説](https://note.com/happy_duck780/n/n6747a089fce7) |
| MiniMax H3 Video / MiniMax H3動画生成 | T2V, I2V and Ref2V workflows / 文章・開始画像・参照画像から動画生成 | [GitHub](https://github.com/FURUYAN1234/comfyui-h3-workflows) · [Guide / 解説](https://note.com/happy_duck780/n/n15e732b3147b) |
| MiniMax H3 MV / MiniMax H3ミュージックビデオ | Music videos from completed songs / 完成曲からMV制作 | [GitHub](https://github.com/FURUYAN1234/comfyui-h3-workflows) · [Guide / 解説](https://note.com/happy_duck780/n/ne8a84cb6db37) |
| KomaOrbit / 一枚絵から3D構図を探すツール | Explore viewpoints and export images / 視点の調整・画像出力 | [GitHub](https://github.com/FURUYAN1234/comfyui-h3-workflows) · [Guide / 解説](https://note.com/happy_duck780/n/n3f68482d5edd) |
| Long Video AnimeSharp Upscaler / 長尺動画AnimeSharpアップスケーラー | Video upscaling with audio retention / 音声を保持して動画を拡大 | [GitHub](https://github.com/FURUYAN1234/comfyui-long-video-upscaler) · [Guide / 解説](https://note.com/happy_duck780/n/n0f190160e307) |
| Japanese Song Creation / 日本語おまかせ作曲（LM Studio × YuE2） | Lyrics and song creation / 歌詞・歌の制作 | [GitHub](https://github.com/FURUYAN1234/ComfyUI-YuE2-Japanese) · [Guide / 解説](https://note.com/happy_duck780/n/n57df44cf7fd2) |
| Japanese Narration / 日本語おまかせナレーション | Voice consultation and speech synthesis / 声の相談・音声生成 | [GitHub](https://github.com/FURUYAN1234/ComfyUI-Local-Narration-Japanese) · [Guide / 解説](https://note.com/happy_duck780/n/nda7ed302d544) |
| MangaScreen JP / 日本語操作・原寸出力対応版 | Manga lines, fills and screentones / 漫画の線画・ベタ・網点処理 | [GitHub](https://github.com/FURUYAN1234/ComfyUI-MangaScreen-JP) · [Guide / 解説](https://note.com/happy_duck780/n/n5c89a250fb82) |
| Codex Usage / Codex 残量 | Windows usage overlay / Windows用の利用枠表示ツール | [GitHub / ソースコード](https://github.com/FURUYAN1234/codex-usage-overlay) · [Guide / 解説](https://note.com/happy_duck780/n/n98e53f17d74a) |
| Local Handoff MCP / ローカルの作業引き継ぎ | Resume work between Codex and Antigravity in the same project folder / 同じ作業フォルダーでCodexとAntigravityの作業を引き継ぐ | [GitHub](https://github.com/FURUYAN1234/local-handoff-mcp) · [Guide / 解説](https://note.com/happy_duck780/n/n806c7bc6de94) |
| AI Tracer Nazori-kun / AIトレーサー なぞり君 | Replay inking and original-color fills in a browser / ブラウザーでペン入れと元色の彩色を再生 | [GitHub](https://github.com/FURUYAN1234/ai-tracer-nazori-kun) · [Guide / 解説](https://note.com/happy_duck780/n/n75301de9493a) |
| CLIP Drop / 習作・ベータ版 | Extract vector strokes and export PSD / CLIP原稿の線をSVGに抽出しPSDを保存 | [GitHub](https://github.com/FURUYAN1234/clip-drop) · [Guide / 解説](https://note.com/happy_duck780/n/n8a38199a75db) |
| FURU Animation Studio | Animate manga panels / 漫画のアニメ制作 | [GitHub](https://github.com/FURUYAN1234/furu-animation-studio) · [Guide / 解説](https://note.com/happy_duck780/n/nf9a11835069c) |

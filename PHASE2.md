# Phase 2　月下の二人

> 当時の実装記録です。現在の攻略ルール、音声、検証手順は [Phase 3](./PHASE3.md) を参照してください。

依頼文の「二人とも無事」を軸にした56秒の自動劇。試写後の再上映は同じカットを使う。撮影を変えるには再制作し、第三工程の報告で「姫の合図に寄る」「刃を追う」を切り替える。どちらでも二人は生還する。

## 制作画面

- 最初の依頼で実装を四つに分解。モデルと Effort をその都度決め、結果と予算を見て成果を取り込む。ログが長い場合は「報告まで送る」。過去の工程は実装計画の「作業履歴」で読み直せる。
- src/work.ts で前任と担当、検出した問題、修正、報告を一つの履歴に組む。ZEN は先に失敗条件を固定し、RUSH は先に編集し、MIX は境界を照合し、WILD は既存の試走を再利用。Effort はスモーク試験、場面単位の確認、追加条件での再試験の範囲に反映する。これらは開発者向けの説明。ゲームではプレイ中の行動で見せる。
- コマンド、ファイル名、測定値、モデルの発言は架空。ブラウザから任意のコードや外部 AI を実行しない。利用枠と上限は初期版を踏襲。非公開の分岐や失敗作は未実装。
- 操演の進行は脚本と目標移動の併用。姫の記憶と忍の判断は演出されたもので、音声認識や自律学習は行わない。見張りの再巡回を待ち、振り子の角度を確かめて渡り、姫が踏み板に着くと開門。到着判定は二人の座標を使う。

## 音響の制作記録

配布するのは public/audio/moon.mp3 のみ。開発用の原音と中間ファイルは output/audio に残し、Git から除外。既存CLIは別名で導入されていた。共有 Mac では AGENTS.md の事前確認を行い、各生成・整音・描画試験を個別に agent-heavy で囲い、並列化しない。

1. irodori-tts-cli、MLX、[Irodori-TTS-v5-Small 8bit](https://huggingface.co/mlx-community/Irodori-TTS-v5-Small-8bit)。scripts/voices.py が台本・演技・シードを JSONL にする。--offline --batch-jsonl output/audio/cast.jsonl で48 kHzの13台詞を収録。最初の二声は VoiceDesign、残りはその生成音を役別に参照。[原モデル](https://huggingface.co/Aratako/Irodori-TTS-v5-Small)は MIT、無許可のなりすまし・誤情報などの禁止事項に従い実在人物の音声は使用しない。
2. [ACE Music V1 Flash](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash/blob/24af681c6be59f85cca8213a898de2e0b854ea04/LICENSE) の MLX 版。既存 ace-music が表示と異なる BF16 をロードし、メモリ圧迫で管理スクリプトが停止。ローカル作業用コピーで --bits 4、--target を lm-mlx-4bit、--staged、別ポート、作業用ライブラリに変更。ログで4-bitとサービス終了を確認。seed 4721、104 BPM、56秒指定で約50秒のインストを採用。コードは Apache-2.0、重みは ACE Music Community License。個別出力にリンク必須とはされず、出力の確認責任は利用側。モデル提供や商用展開の前に所得・収入基準、表示、利用制限を改めて確認する。
3. [Stable Audio 3 optimized](https://huggingface.co/stabilityai/stable-audio-3-optimized/blob/main/LICENSE.md) の Small-SFX。sa3-sfx batch scripts/foley.json を --out-dir output/audio で実行。MLX、sm-sfx FP16、same-s、8 steps。格子と門、足音、刃、歯車、夜気を生成。Stability AI Community License の非商用ローカル評価として使用。出力の扱いは同条項4(c)(iii)、[Gemma 条件](https://ai.google.dev/gemma/terms)と各利用ポリシーも対象。商用化前には登録・収益条件、公開形態を要確認。出力の他モデル学習への転用はしない。
4. scripts/mix.py は Python、NumPy、FFmpeg と libmp3lame を使用。src/lines.json の字幕開始時刻を台詞配置にも使用。劇伴は薄く残した夜気と足音に場所を空けるため約10秒で一旦切り、約16秒から続けた。台詞で伴奏を下げ、刃が声にかかる二箇所は個別に減衰。最後は笛と庭の残響。開発時にステレオ32 kHz・128 kbpsへまとめ、ブラウザでは鈴と歩幅由来の音を加える。
5. 音を有効にした受注操作で AudioContext を起こして先読み。復号後のデータを再試写でも使い、タブ非表示では演出時刻の進行と劇伴を止め、復帰時は同じ時刻から再生。実機の復号先が48 kHzなら約21 MiB。再生にモデルや制作環境は不要。

生成物だけをゲームに含め、モデルや第三者ツールは再配布しない。各モデルの条件を確認した範囲は今回のローカル試作。生成物の権利の独占性・非侵害を保証するものではない。

### 劇伴プロンプト

> Original cinematic Japanese chamber score in D minor, moonlit stealth scene. Sparse muted koto ostinato and expressive breathy shakuhachi phrases over bowed cello, build into a dramatic urgent chase with tight taiko drums, staccato strings and shamisen, then resolve into a tender sweeping string and bamboo flute finale. Acoustic, instrumental only, vivid dynamic contrasts, detailed natural recording.

## 動作確認の手順

起動と共有ロックの手順は [MVP.md](MVP.md) 参照。開発では npm run build、npm test、ブラウザは npm run review -- pc / phone / tablet を一つずつ実行する。スクリーンショットは output/playwright に保存。音声はページ内の再生開始、レベルの標本検査と、生成した素材・ミックスの聴感確認を区別する。

- PC は ZEN 4 Pro / High で上限に達し、無料モデルで統合。スマホ幅は無料モデルのみ。タブレット幅は MIX 3.5 から RUSH 2 Flash へ引き継いで Low を選択する。
- 第三工程でタブレット幅だけ刃のカットを指定。各試写後に再上映し、WEBGL_lose_context で中断させ、判定保留から再受注時の 0% を確認。

## 検証・改善記録（2026-12-28）

- npm run build 成功。strict 型検査、3D チャンク約126 kB gzip。音源は56秒、約876 KiB、静的成果物は合計約1.4 MiB。実行時依存の追加なし。
- npm test は4件成功。全20,736入力の精算、上限時切替、モデルと Effort ごとの作業順・報告、撮影指示と無料切替の両立。全入力での再生試験は行っていない。
- Playwright Chromium で受注・割当・報告・試写・評価と復帰を確認。スマホ相当 390×844 は WILD のみで完走。柱の修正後に26秒台の刃と二人の位置を再確認した。PC 1120×704 の High は枠を使い切って WILD に交代し、姫の寄りで上映。タブレット相当 820×1100 は担当を変更し、刃を追うカットで完走した。タブレット相当で消音解除後に試験側が古い AudioContext の測定器を再利用してタイムアウト。コンテキスト別に測定器を作り直し、約19秒での OFF → ON 後に長尺音源が再開するところまで確認した。
- 絵の検査は実時間再生中の時点別スクリーンショットを使用。縦画面で新設した柱が刃の通過を隠したため、視点を柱の内側に移動。二人の寄りを少し引き、見張りの折り返しで障子へ切り返すよう変更。取込後も実装計画から各工程の履歴を開ける。
- 台詞13本、劇伴と各効果音の抜粋、最初のミックス全編を区切って聴取。門の音、足音の折り返し、最後の笛の消え際を確認。刃と合図が競ったので重なる刃を下げて足音を上げ、20〜28秒の修正版を再試聴。音源の聴取はツール用モノラル変換。ブラウザ側は長尺音源の開始と信号を測定した。ブラウザが重ねる鈴・足音まで含めた最終出力の実スピーカー試聴、ステレオ定位の主観評価は未実施。
- 未検証は iPad A16 実機、スマートフォン実機、Safari、実機での発熱・メモリ・持続 FPS、画面回転、通話などによる音声中断。端末幅の代替確認を実機性能の保証にはしていない。曲・声・効果音は固定ミックスで、再生中の個別音量調整はない。生成した日本語音声には抑揚が控えめな箇所がある。人物の踏み込みや口元は簡略表現。字幕・演出タイミングには実機での調整余地がある。

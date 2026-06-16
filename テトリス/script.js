// どのキーが押されているかを「キー名: true/false」で管理する空のオブジェクトを作成
const keys = {};

// キーボードのキーが押し下げられた時に動くイベントリスナーを登録
window.addEventListener('keydown', (e) => {
    // 押されたキーの名前（e.key）をキーとして、状態を true（押されている）にする
    keys[e.key] = true;
});
// キーボードのキーが離された時に動くイベントリスナーを登録
window.addEventListener('keyup', (e) => {
    // 離されたキーの名前（e.key）をキーとして、状態を false（離されている）にする
    keys[e.key] = false;
});

// （重複処理）もうひとつキーの状態を保持するための空オブジェクトを作成
const keysPressed = {};

// （重複処理）キーが押し下げられた時に動く2つ目のイベントリスナー
window.addEventListener('keydown', (e) => {
    // こちらのオブジェクトでも押されたキーの状態を true にする
    keysPressed[e.key] = true;
});
// （重複処理）キーが離された時に動く2つ目のイベントリスナー
window.addEventListener('keyup', (e) => {
    // こちらのオブジェクトでも離されたキーの状態を false にする
    keysPressed[e.key] = false;
});


// キーの長押しを検知してゲームを動かすためのメインループ関数
function gameInputLoop() {
    // ゲームが実行中でない、または一時停止中、またはゲームオーバーなら処理を中断する
    if (!isGameRunning || isPaused || isGameOver) return;

    // プレイヤー1（P1）が操作可能な状態である場合
    if (p1.isActive) {
        // 現在のモードが「1人プレイ（1P）」モードの時
        if (gameMode === '1P') {
            // 『a』『A』『左矢印』のいずれかが押されていたら、P1を左に移動（-1マス）
            if (keys['a'] || keys['A'] || keys['ArrowLeft']) p1.move(-1);
            // 『d』『D』『右矢印』のいずれかが押されていたら、P1を右に移動（+1マス）
            if (keys['d'] || keys['D'] || keys['ArrowRight']) p1.move(1);
            // 『w』『W』『上矢印』のいずれかが押されていたら、P1のブロックを回転させる
            if (keys['w'] || keys['W'] || keys['ArrowUp']) p1.rotate();
            // 下キーは長押しで加速などにする場合ここに処理（開発用のメモ書き）
        // 「2人プレイ（2P）」モードの時
        } else {
            // 2PモードのP1は『a』または『A』のみで左に移動
            if (keys['a'] || keys['A']) p1.move(-1);
            // 2PモードのP1は『d』または『D』のみで右に移動
            if (keys['d'] || keys['D']) p1.move(1);
            // 2PモードのP1は『w』または『W』のみでブロックを回転
            if (keys['w'] || keys['W']) p1.rotate();
        }
    }

    // 2Pモード、かつプレイヤー2（P2）が操作可能な状態である場合
    if (gameMode === '2P' && p2.isActive) {
        // 『左矢印』キーが押されていたら、P2を左に移動（-1マス）
        if (keys['ArrowLeft']) p2.move(-1);
        // 『右矢印』キーが押されていたら、P2を右に移動（+1マス）
        if (keys['ArrowRight']) p2.move(1);
        // 『上矢印』キーが押されていたら、P2のブロックを回転させる
        if (keys['ArrowUp']) p2.rotate();
    }

    // ブラウザの描画タイミングに合わせて、このループ関数を何度も高速に再帰呼び出しする
    requestAnimationFrame(gameInputLoop);
}

// 最後に実行開始（開発用メモ：試合を始める関数の中でこれを1度呼び出す必要がある）
// 盤面の縦のマス数を20に設定
const STAGE_ROWS = 20; 
// 盤面の横のマス数を10に設定
const STAGE_COLS = 10; 

// テトリスブロック（7種類）の形状（相対座標）とカラーコードを定義した配列
const SHAPES = [
    { coords: [[0,0], [0,1], [0,2], [0,3]], color: '#00f0f0' }, // I型（水色）
    { coords: [[0,0], [1,0], [2,0], [2,1]], color: '#f0a500' }, // L型（オレンジ）
    { coords: [[0,1], [1,1], [2,1], [2,0]], color: '#0000f0' }, // J型（青）
    { coords: [[0,0], [0,1], [1,0], [1,1]], color: '#f0f000' }, // O型（黄色）
    { coords: [[0,0], [0,1], [1,1], [1,2]], color: '#f00000' }, // Z型（赤）
    { coords: [[0,1], [0,2], [1,0], [1,1]], color: '#00f0f0' }, // S型（水色になってしまっているが通常は緑）
    { coords: [[0,1], [1,0], [1,1], [1,2]], color: '#a000f0' }  // T型（紫）
];

// 初期設定：ゲームモードを『1P』に設定
let gameMode = '1P'; 
// 初期設定：ゲームオーバーフラグを false（ゲーム中）に設定
let isGameOver = false;
// 初期設定：ゲームが動いているかのフラグを false（停止中）に設定
let isGameRunning = false; 
// 初期設定：一時停止フラグを false（動いている）に設定
let isPaused = false; 

// タイマー用の経過秒数を記録する変数（最初は0秒）
let gameTimeSeconds = 0;
// タイマーのカウントを管理するインターバルIDを格納する変数
let timerIntervalID = null;

// プレイヤーごとの画面やブロックの処理をまとめた「TetrisPlayer」クラスを定義
class TetrisPlayer {
    // プレイヤーが作成されるときに最初に1度だけ実行される初期化処理
    constructor(tableId, id, overlayId) {
        // 対象プレイヤーのHTMLテーブル要素（ステージ盤面）を取得
        this.table = document.getElementById(tableId);
        // 対象プレイヤーのHTMLオーバーレイ要素（準備画面などの幕）を取得
        this.overlay = document.getElementById(overlayId);
        // プレイヤーの識別用ID（1ならP1、2ならP2）を保存
        this.id = id; 
        // 現在操作しているブロックの基準点となる「行（縦）の座標」を初期化
        this.r = 0;
        // 現在操作しているブロックの基準点となる「列（横）の座標」を初期化
        this.c = 0;
        // 操作中のブロックを構成する4マスの相対座標リストを格納する配列
        this.shapeCoords = [];
        // 操作中のブロックのカラーコードを格納する変数
        this.color = '';
        // プレイヤーが現在ゲーム進行中（生存しているか）のフラグ
        this.isActive = false;      
        // プレイヤーが準備を終えてゲームをスタートしたかのフラグ
        this.isGameStarted = false; 
        // ブロックの自動落下ループを管理するタイマーIDを格納する変数
        this.loopID = null;         
        // ブロックが自動で下に落ちるスピード（ミリ秒単位。数字が小さいほど速い）
        this.speed = 600;    
        // 最後に左右移動などのキー入力を受け付けた時刻（ミリ秒）を記録する変数
        this.lastMoveTime = 0;
        // キーの連続入力を制限するための猶予時間（100ミリ秒に1回だけ移動を許可）
        this.moveDelay = 100; // ms単位       
    }

    // ゲーム盤面（HTMLのテーブル）を0から組み立てる関数
    createStage() {
        // 一度テーブルの中身（古いマスなど）をすべて空にする
        this.table.innerHTML = '';
        // 縦方向に「指定マス数（20） + 上下の壁（2マス）」の数だけループ
        for (let r = 0; r < STAGE_ROWS + 2; r++) {
            // HTMLの行要素（<tr>）を作成
            const tr = document.createElement('tr');
            // 横方向に「指定マス数（10） + 左右の壁（2マス）」の数だけループ
            for (let c = 0; c < STAGE_COLS + 2; c++) {
                // HTMLのセル要素（<th>）を作成
                const th = document.createElement('th');
                // もし一番上、一番下、一番左、一番右のマスだった場合
                if (r === 0 || r === STAGE_ROWS + 1 || c === 0 || c === STAGE_COLS + 1) {
                    // そのセルに「壁」であることを示すCSSクラス名をつける
                    th.className = 'wall';
                }
                // 作成したセルを行（<tr>）の中に追加
                tr.appendChild(th);
            }
            // 完成した行をテーブル（<table>）の中に追加
            this.table.appendChild(tr);
        }
    }

    // 指定した行（r）と列（c）の位置にあるHTMLのセル要素をピンポイントで取得する関数
    getCell(r, c) {
        return this.table.rows[r].cells[c];
    }

    // 新しいブロックを画面の一番上に生成する関数
    initializeBlock() {
        // もし自分がゲームオーバーなどで操作不可状態なら何もしない
        if (!this.isActive) return;
        // ブロックの初期出現位置の「行」を1行目に設定
        this.r = 1;
        // ブロックの初期出現位置の「列」を画面の真ん中（10マスの半分で5マス目）に設定
        this.c = Math.floor(STAGE_COLS / 2);
        
        // 7種類のブロックからランダムに1つの番号（0〜6）を選ぶ
        const randomType = Math.floor(Math.random() * SHAPES.length);
        // 選ばれた番号のブロックデータを取得
        const selectedBlock = SHAPES[randomType];
        
        // 元の配列データを壊さないようにコピーして、ブロックの座標をセットする
        this.shapeCoords = selectedBlock.coords.map(p => [...p]);
        // ブロックの色をセットする
        this.color = selectedBlock.color;
        
        // もしブロックが出現した瞬間に何かにぶつかっている（ゲームオーバー）なら
        if (this.gameOverJudge()) {
            // プレイヤーの操作フラグを折る（死亡）
            this.isActive = false;
        } else {
            // ぶつかってなければ、画面に『操作中（active）』としてブロックを描画する
            this.drawBlock('active');
        }
    }

    // ブロックを画面に表示（または消去）する関数
    drawBlock(statusClass) {
        // ブロックを構成する4つのマスに対して1つずつ処理
        this.shapeCoords.forEach(p => {
            // 盤面上の実際の「行」の位置を計算
            const targetR = this.r + p[0];
            // 盤面上の実際の「列」の位置を計算
            const targetC = this.c + p[1];
            // 計算した位置が、盤面の有効な範囲内（壁も含めたサイズ内）に収まっているか確認
            if (targetR >= 0 && targetR < STAGE_ROWS + 2 && targetC >= 0 && targetC < STAGE_COLS + 2) {
                // その位置のHTMLセル要素を取得
                const cell = this.getCell(targetR, targetC);
                // セルが存在し、かつそこが「固定された壁」ではない場合
                if (cell && !cell.classList.contains('wall')) {
                    // もし引数が 'active' （描画）指示だった場合
                    if (statusClass === 'active') {
                        // 操作中であることを示す CSSクラス 'active' をセルに付与
                        cell.classList.add('active');
                        // セルの背景色をブロックの固有色に塗り替える
                        cell.style.backgroundColor = this.color; 
                    // 引数が null など（消去）の指示だった場合
                    } else {
                        // 操作中クラス 'active' をセルから外す
                        cell.classList.remove('active');
                        // セルの背景色を空っぽにして透明に戻す
                        cell.style.backgroundColor = '';         
                    }
                }
            }
        });
    }

    // 移動先や回転先で、他のものにぶつからないかを先回りして調べる関数
    collides(nextR, nextC, nextShape) {
        // ブロックの4マスのうち、1箇所でも「ぶつかる条件」に当てはまるかチェック
        return nextShape.some(p => {
            // 移動・回転先での実際の「行」の位置
            const targetR = nextR + p[0];
            // 移動・回転先での実際の「列」の位置
            const targetC = nextC + p[1];
            // 盤面の外（画面外）にはみ出してしまう場合は「ぶつかる」と判定（true）
            if (targetR < 0 || targetR >= STAGE_ROWS + 2 || targetC < 0 || targetC >= STAGE_COLS + 2) {
                return true; 
            }
            // その位置のHTMLセル要素を取得
            const cell = this.getCell(targetR, targetC);
            // セルが「壁(wall)」「固定されたブロック(inactive)」「お邪魔岩(stone)」のいずれかであればぶつかると判定（true）
            return cell.classList.contains('wall') || 
                   cell.classList.contains('inactive') || 
                   cell.classList.contains('stone');
        });
    }

    // ブロックが「あと1マス下に落ちることができるか」を判定する関数
    fallJudge() {
        // 現在の位置から「行を+1（1マス下）」にした場所にぶつかるものが無いかを反転して返す（無いならtrue）
        return !this.collides(this.r + 1, this.c, this.shapeCoords);
    }

    // ブロックを1マス下に落下させる関数
    fall() {
        // いったん現在の位置のブロックの見た目を消す
        this.drawBlock(null);
        // ブロックの縦座標を1増やす
        this.r++;
        // 新しい位置にブロックを描画する
        this.drawBlock('active');
    }

    // 下に落ちなくなったブロックをその場に固定する関数
    fix() {
        // ブロックの4マスに対して処理
        this.shapeCoords.forEach(p => {
            // 固定されるセルの要素を取得
            const cell = this.getCell(this.r + p[0], this.c + p[1]);
            // 操作中クラス（active）を削除
            cell.classList.remove('active');
            // 固定済みクラス（inactive）を付与して、もう動かないようにする
            cell.classList.add('inactive');
        });
    }

    // ゲームオーバー（出現位置で既にぶつかっているか）を判定する関数
    gameOverJudge() {
        // 現在の位置と形でぶつかりが発生しているかをそのまま返す
        return this.collides(this.r, this.c, this.shapeCoords);
    }

    // ブロックを左右に動かす関数（dcは -1なら左、1なら右）
    move(dc) {
        // 現在の時刻を取得
        const now = Date.now();
        // 前回動かした時刻から100ミリ秒経っていなければ、ボタン押しっぱなしによる暴走を防ぐため処理を無視
        if (now - this.lastMoveTime < this.moveDelay) return; 
        // そもそもゲームが動いていない、または誰かがゲームオーバー、一時停止中なら無視
        if (!this.isActive || isGameOver || !isGameRunning || isPaused) return;
        // もし「横にdcマス動いた先」がどこにもぶつからない安全な場所なら
        if (!this.collides(this.r, this.c + dc, this.shapeCoords)) {
            // 今のブロックを消す
            this.drawBlock(null);
            // 横の座標（列）をdc分だけ書き換える
            this.c += dc;
            // 新しい位置にブロックを描く
            this.drawBlock('active');
            // 最後に動かした時刻を「今」に更新する
            this.lastMoveTime = now;
        }
    }

    // ブロックを右に90度回転させる関数
    rotate() {
        // ゲームが操作可能な状態でなければ処理を無視
        if (!this.isActive || isGameOver || !isGameRunning || isPaused) return;
        // いったん現在のブロックを消去
        this.drawBlock(null);
        // 数学的な座標反転を使って、90度回転させた後の新しい4マスの相対座標を計算
        const rotatedShape = this.shapeCoords.map(p => [p[1], -p[0]]);

        // 壁際で回転した時にめり込まないようにするための位置補正のリスト
        const shifts = [[0,0], [0,1], [0,-1], [-1,0], [0,2], [0,-2]];
        // ずらしパターンを順番に試すループ
        for (let i = 0; i < shifts.length; i++) {
            //「行」の位置（上下のずらしを適用）
            const testR = this.r + shifts[i][0];
            // 「列」の位置（左右のずらしを適用）
            const testC = this.c + shifts[i][1];
            // もしそのずらした位置が「どこにもぶつからない」場所であれば
            if (!this.collides(testR, testC, rotatedShape)) {
                // 実際の座標にそのテスト位置を採用する
                this.r = testR;
                this.c = testC;
                // ブロックの形を回転後のデータに置き換える
                this.shapeCoords = rotatedShape;
                // 補正が成功したのでずらしループを抜ける
                break;
            }
        }
        // 最終決定した位置と形でブロックを描画する
        this.drawBlock('active');
    }

    // 横一列が揃っているか確認して消去し、2Pモードなら相手を攻撃する関数
    eraseAndAttack(opponent) {
        // 消したラインの数を数えるカウンター
        let erasedLines = 0;

        // 盤面の一番下の行（20行目）から一番上の行（1行目）に向かって下から順にチェック
        for (let r = STAGE_ROWS; r >= 1; r--) {
            // 最初はその行がすべて埋まっている（true）と仮定する
            let isRowFull = true;
            // その行にお邪魔ブロック（stone）が含まれているかどうかのフラグ
            let containsStone = false;

            // 1マス目（左端）から10マス目（右端）まで横に見ていくループ
            for (let c = 1; c <= STAGE_COLS; c++) {
                // 調べるセルを取得
                const cell = this.getCell(r, c);
                
                // もしセルに「お邪魔ブロック（stone）」が含まれていたら
                if (cell.classList.contains('stone')) {
                    // フラグを true にする（お邪魔が混ざった行は消せない仕様のため）
                    containsStone = true;
                }

                // もしセルが「固定ブロック」でも「お邪魔ブロック」でもない（つまり空欄がある）なら
                if (!cell.classList.contains('inactive') && !cell.classList.contains('stone')) {
                    // この行は揃っていないのでフラグを false にして横チェックを終了
                    isRowFull = false;
                    break;
                }
            }

            // もし「横一列がすべて埋まっていて」かつ「お邪魔ブロックを含まない通常ブロックの列」なら
            if (isRowFull && !containsStone) {
                // 消したラインの数を1増やす
                erasedLines++;
                // HTMLテーブルからその行（r番目）をバッサリ削除する
                this.table.deleteRow(r);
                
                // 削除した分、一番上（1行目。壁のすぐ下）に新しい空の行を挿入する
                const newTr = this.table.insertRow(1);
                // 新しい行に12マス分（左右の壁含む）のセルを作るループ
                for (let c = 0; c < STAGE_COLS + 2; c++) {
                    const th = document.createElement('th');
                    // 左右の端っこなら「壁（wall）」クラスをつける
                    if (c === 0 || c === STAGE_COLS + 1) th.className = 'wall';
                    // 行にセルを追加
                    newTr.appendChild(th);
                }
                // 行を削除して全体が下にズレたため、調査する行のインデックスを1つ戻して調整
                r++; 
            }
        }

        // もし1ライン以上消していて、かつ2P対戦モードであり、相手が存在して生きているなら
        if (erasedLines > 0 && gameMode === '2P' && opponent && opponent.isActive) {
            // 相手のオブジェクトに向かって「消したライン数」分の攻撃を送信する
            opponent.receiveAttack(erasedLines);
        }
    }

    // 相手からお邪魔ブロックによる攻撃を受けたときに動く関数
    receiveAttack(linesCount) {
        // いったん自分の画面の操作中ブロックを非表示にする（バグ防止）
        this.drawBlock(null);

        // 送られてきた攻撃のライン数（linesCount）の分だけループ
        for (let i = 0; i < linesCount; i++) {
            // 画面の一番上（1行目）の行を削除する
            this.table.deleteRow(1);

            // 画面の下側（STAGE_ROWS番目、つまり20行目）に新しい攻撃行を挿入する
            const newTr = this.table.insertRow(STAGE_ROWS);
            // 横12マス分の中身を作成
            for (let c = 0; c < STAGE_COLS + 2; c++) {
                const th = document.createElement('th');
                // 左右の端っこなら「壁（wall）」にする
                if (c === 0 || c === STAGE_COLS + 1) {
                    th.className = 'wall';
                // それ以外の内側の10マスはすべて「お邪魔岩（stone）」にする
                } else {
                    th.className = 'stone'; 
                }
                newTr.appendChild(th);
            }
            // 下からせり上がって盤面全体が1マス分上にズレたため、自分の操作中ブロックの位置も1つ上にずらす
            this.r--; 
        }

        // 位置調整が終わったので、再び操作中のブロックを描画する
        this.drawBlock('active');
    }

    // ブロックを一定時間ごとに自動で下に落とし続けるループ関数
    startLoop() {
        // ゲームオーバー、自身が死亡、またはゲームが走っていなければ即座に終了
        if (isGameOver || !this.isActive || !isGameRunning) return;

        // 一時停止中でなければ処理を実行
        if (!isPaused) {
            // もし下に落ちることができるなら
            if (this.fallJudge()) {
                // 1マス下に落とす
                this.fall();
            // 下に落ちられない（底や他のブロックに乗っかった）なら
            } else {
                // その場に固定する
                this.fix();
                // 自分がP1（idが1）なら相手はP2、それ以外なら相手はP1として相手の情報を取得
                const opponent = (this.id === 1) ? p2 : p1;
                // ラインの消去チェックとお邪魔攻撃の処理を実行
                this.eraseAndAttack(opponent);
                // 次の新しいブロックを一番上にセットする
                this.initializeBlock();
            }
            // 誰かが死んでないかなど、ゲーム全体の状況を確認する
            checkGameStatus();
        }

        // まだゲームが続いていれば
        if (!isGameOver && this.isActive && isGameRunning) {
            // 自分の設定スピード（ミリ秒）を待ってから、このstartLoopを再度実行する（タイマーをloopIDに保存）
            this.loopID = setTimeout(() => this.startLoop(), this.speed);
        }
    }

    // ゲームを強制停止し、画面に準備を促すオーバーレイを復活させる関数
    stopGame() {
        // もし自動落下のタイマーが動いていれば、クリアして止める
        if (this.loopID) clearTimeout(this.loopID);
        // タイマーIDの変数を空にする
        this.loopID = null;
        // 操作可能フラグを折る
        this.isActive = false;
        // ゲームスタートフラグも折る
        this.isGameStarted = false;
        // 画面を覆う準備用のover rayの「hidden」クラスを消して、画面に表示させる
        this.overlay.classList.remove('hidden'); 
    }
}

// プレイヤー1のインスタンスを作成
const p1 = new TetrisPlayer('stageP1', 1, 'p1Overlay');
// プレイヤー2のインスタンス（2P用）を作成
const p2 = new TetrisPlayer('stageP2', 2, 'p2Overlay');

// 指定された画面（screenId）だけを表示して、他の画面を隠す画面切り替え関数
function showScreen(screenId) {
    // すべての画面要素（.screen）から、表示中を示す 'active' クラスを一旦すべて消す
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    // 指定された画面要素にだけ 'active' クラスをつけて目の前に表示させる
    document.getElementById(screenId).classList.add('active');
}

// 誰かがゲームオーバーになったかを監視し、結果の帯（リボン）を表示する関数
function checkGameStatus() {
    // 既にゲームオーバー判定が下されているなら、二重に処理しないよう終了
    if (isGameOver) return;

    // P1の結果表示用の帯（リボン）要素を取得
    const p1Ribbon = document.getElementById('p1ResultRibbon');
    // P2の結果表示用の帯（リボン）要素を取得
    const p2Ribbon = document.getElementById('p2ResultRibbon');
    // ゲーム終了後に表示される、リトライ等のボタンが載った黒い画面（オーバーレイ）を取得
    const choiceOverlay = document.getElementById('endChoiceOverlay');

    // 誰かが死んだかどうかの判定用フラグ
    let someoneDied = false;
    // 引き分けになったかどうかの判定用フラグ
    let drawMode = false;
    // P1が勝ったかどうかの判定用フラグ
    let p1Winner = false;

    // もし現在のモードが「1P」モードなら
    if (gameMode === '1P') {
        // P1がゲームを始めていたのに、操作不可（死亡）になっていた場合
        if (!p1.isActive && p1.isGameStarted) {
            // 「誰かが死んだ」フラグを true にする
            someoneDied = true;
        }
    // もし現在のモードが「2P」対戦モードなら
    } else if (gameMode === '2P') {
        // 二人ともしっかりとゲームをスタートしている状態の時
        if (p1.isGameStarted && p2.isGameStarted) {
            // もしP1もP2も同時に死亡（isActiveが両方false）した場合
            if (!p1.isActive && !p2.isActive) {
                someoneDied = true;
                drawMode = true; // 引き分けフラグを true にする
            // P1だけが死亡した場合（＝P2の勝ち）
            } else if (!p1.isActive) {
                someoneDied = true;
                p1Winner = false; // P1の勝利フラグを false にする
            // P2だけが死亡した場合（＝P1の勝ち）
            } else if (!p2.isActive) {
                someoneDied = true;
                p1Winner = true; // P1の勝利フラグを true にする
            }
        }
    }

    // 上記のチェックで「誰かの死亡（決着）」が確認された場合
    if (someoneDied) {
        // ゲームオーバーフラグを真にする
        isGameOver = true;
        // ゲームの進行ループフラグを偽にして止める
        isGameRunning = false; 
        // 画面上部で動いている試合時間タイマーを止める
        stopTimer(); 

        // 【ステップ 1】まず画面に勝敗の結果を表示する
        if (gameMode === '1P') {
            // 1P用の赤い帯のデザインクラスを付与
            p1Ribbon.className = "result-ribbon gameover";
            // 文字を「GAME OVER」にする
            p1Ribbon.textContent = "GAME OVER";
            // 隠しクラスを外して画面に出現させる
            p1Ribbon.classList.remove('hidden');
        } else {
            // 2P対戦モードで、もし引き分け（同時死亡）なら
            if (drawMode) {
                // 両者の帯のデザインをグレーの引き分け用（draw）にし、文字を「DRAW」にする
                p1Ribbon.className = p2Ribbon.className = "result-ribbon draw";
                p1Ribbon.textContent = p2Ribbon.textContent = "DRAW";
            // P1の勝ちなら
            } else if (p1Winner) {
                // P1に緑の「WINNER」、P2に薄黒の「LOSER」をセット
                p1Ribbon.className = "result-ribbon winner"; p1Ribbon.textContent = "WINNER";
                p2Ribbon.className = "result-ribbon loser"; p2Ribbon.textContent = "LOSER";
            // P2の勝ちなら（P1の負け）
            } else {
                // P1に薄黒の「LOSER」、P2に緑の「WINNER」をセット
                p1Ribbon.className = "result-ribbon loser"; p1Ribbon.textContent = "LOSER";
                p2Ribbon.className = "result-ribbon winner"; p2Ribbon.textContent = "WINNER";
            }
            // 両者のリボンから隠しクラスを外して、画面の左右に表示させる
            p1Ribbon.classList.remove('hidden');
            document.getElementById('p2ResultRibbon').classList.remove('hidden');
        }

        // 【ステップ 2】リボンが表示されてから「0.8秒（800ms）」だけわざと遅らせて処理を実行
        setTimeout(() => {
            // 盤面全体を暗く覆い、中央に「リトライ」「終了」ボタンが載ったメニュー（choiceOverlay）を表示する
            choiceOverlay.classList.remove('hidden');
        }, 800); 
    }
}

// 試合時間タイマーをスタートさせる関数
function startTimer() {
    // 念のため動いている既存のタイマーを一度クリアする
    stopTimer();
    // 1秒（1000ミリ秒）ごとに中の処理を繰り返すタイマーを起動し、IDを保存
    timerIntervalID = setInterval(() => {
        // 一時停止中でなく、ゲームが実行中で、ゲームオーバーでもない場合
        if (!isPaused && isGameRunning && !isGameOver) {
            // 経過秒数の変数を1増やす
            gameTimeSeconds++;
            // 画面のタイマー表示（00:00など）を書き換える
            updateTimerDisplay();
        }
    }, 1000);
}

// タイマーのカウントを止める関数
function stopTimer() {
    // タイマーIDが存在していれば、インターバル処理を強制終了する
    if (timerIntervalID) clearInterval(timerIntervalID);
    // IDを格納していた変数を空にする
    timerIntervalID = null;
}

// タイマーを0秒にリセットする関数
function resetTimer() {
    // タイマーを止める
    stopTimer();
    // 秒数のカウントを0に戻す
    gameTimeSeconds = 0;
    // 画面の表示も「00:00」に更新する
    updateTimerDisplay();
}

// 内部の経過秒数を「分:秒」のきれいな文字列に直してHTMLに表示する関数
function updateTimerDisplay() {
    // 全体の秒数を60で割って「分」を計算（小数点以下切り捨て）
    const minutes = Math.floor(gameTimeSeconds / 60);
    // 60で割った余りから「秒」を計算
    const seconds = gameTimeSeconds % 60;
    // 分と秒をそれぞれ「2桁固定（1桁なら頭に0をつける）」にしてコロンで繋ぐ
    const formattedStr = 
        String(minutes).padStart(2, '0') + ":" + String(seconds).padStart(2, '0');
    // HTMLの共有タイマー要素の文字テキストを、作った文字列に書き換える
    document.getElementById('sharedTimer').textContent = formattedStr;
}

// ゲーム終了時に出現したリボンやボタンメニューなどのすべての演出UIを隠す関数
function clearAllEndUI() {
    document.getElementById('p1ResultRibbon').classList.add('hidden');
    document.getElementById('p2ResultRibbon').classList.add('hidden');
    document.getElementById('endChoiceOverlay').classList.add('hidden');
}

// モードを選択して、ゲーム画面やプレイヤーの状態を「初期準備」する関数
function prepareGame(mode) {
    // 引数で渡されたモード（'1P' または '2P'）をグローバル変数に格納
    gameMode = mode;
    // ゲームオーバー状態をリセット（false）
    isGameOver = false;
    // まだ始まっていないので実行フラグは false
    isGameRunning = false;
    // 一時停止状態も解除（false）
    isPaused = false;
    // 一時停止ボタンのテキストを「一時停止」に初期化
    document.getElementById('pauseBtn').textContent = "一時停止";

    // 試合開始直前のカウントダウン用等のオーバーレイを隠す
    document.getElementById('matchStartOverlay').classList.add('hidden');
    // 前回のゲームオーバー時のリボンなどを綺麗に消す
    clearAllEndUI(); 
    // ホーム画面を隠して、ゲーム用のメイン画面（gameScreen）を表示する
    showScreen('gameScreen');

    // P1のテトリス盤面を新しく組み立てる
    p1.createStage();
    // P1のゲーム状態を一度完全にストップ（初期状態）にする
    p1.stopGame(); 

    // タイマーを00:00にリセット
    resetTimer();

    // 画面上の共通タイマー要素を取得
    const timerEl = document.getElementById('sharedTimer');
    // 2つのゲーム盤面を包んでいるコンテナ要素を取得
    const containerEl = document.querySelector('.game-container');
    // タイマー要素から、過去についていたかもしれない表示切り替え用クラスを一旦すべて削除
    timerEl.classList.remove('hidden', 'mode-1p', 'mode-2p');

    // もし選んだのが「1P」モードだった場合
    if (gameMode === '1P') {
        // P1の見出しテキストを「Player 1」にする
        document.getElementById('p1Title').textContent = "Player 1";
        // P1側の操作説明テキストを1P用に書き換える（矢印キーやWASDの両方が使える旨）
        document.getElementById('p1ControlsText').innerHTML = "<strong>【1P 操作方法】</strong><br>移動: [A][D] または [←][→]<br>落下: [S] または [↓]<br>回転: [W] または [↑]";
        // 2P側の画面（右半分のパネル）を丸ごと非表示（display: none）にする
        document.getElementById('p2Pane').style.display = 'none';
        
        // 1つの画面が中央に綺麗に収まるよう、左右の隙間（gap）を0pxにする
        containerEl.style.gap = "0px"; 
        // タイマーが1P用の右側ベストポジションに配置されるよう、専用のCSSクラスを付与
        timerEl.classList.add('mode-1p');
    // 選んだのが「2P」対戦モードだった場合
    } else {
        // P1の見出しテキストを「Player 1 (Left)」に変更
        document.getElementById('p1Title').textContent = "Player 1 (Left)";
        // P1側の操作説明を2P専用（WASDのみ）に書き換える
        document.getElementById('p1ControlsText').innerHTML = "<strong>【1P 操作方法】</strong><br>移動: [A][D] / 落下: [S]<br>回転: [W]";
        // 隠されていた2P側の画面（右半分のパネル）を表示（display: block）させる
        document.getElementById('p2Pane').style.display = 'block';
        
        // 2つの画面がくっつきすぎないように、間に140pxの十分な隙間（gap）を開ける
        containerEl.style.gap = "140px"; 
        // タイマーが2つの画面の真ん中に浮くように、2P専用のCSSクラスを付与
        timerEl.classList.add('mode-2p');
        // P2用のテトリス盤面を新しく組み立てる
        p2.createStage();
        // P2のゲーム状態も一度完全にストップ（初期状態）にする
        p2.stopGame();
    }
}

// 各プレイヤーが速度（難易度）を選んで「準備完了（Ready）」ボタンを押した時の処理
function playerSignalReady(player, speedSelectId) {
    // もしそのプレイヤーが既に準備完了していれば、二重処理を防ぐため何もせず戻る
    if (player.isGameStarted) return;

    // プレイヤーが選択した速度セレクトボックス（<select>）の要素を取得
    const selectEl = document.getElementById(speedSelectId);
    // セレクトボックスの選択値（文字列）を10進数の数値に変換して、プレイヤーの落下速度（speed）に設定
    player.speed = parseInt(selectEl.value, 10);

    // そのプレイヤーの画面を塞いでいた「準備完了」を促す幕（overlay）を隠す
    player.overlay.classList.add('hidden');
    // プレイヤー単体の準備完了フラグを true にする
    player.isGameStarted = true; 

    // もし1Pモードなら、1人が準備完了した時点ですぐに
    if (gameMode === '1P') {
        // 最終的な「対戦開始ボタン」がついた中央のポップアップ幕を表示する
        document.getElementById('matchStartOverlay').classList.remove('hidden');
    // 2Pモードなら
    } else {
        // P1とP2の「二人ともが」準備完了状態になったことを確認して
        if (p1.isGameStarted && p2.isGameStarted) {
            // 中央の「対戦開始ボタン」がついたポップアップ幕を表示する
            document.getElementById('matchStartOverlay').classList.remove('hidden');
        }
    }
}

// 中央の「対戦開始」ボタンを押して、本当の試合をスタートさせる関数
function startTheMatch() {
    // 中央の「対戦開始」ポップアップ幕を非表示にする
    document.getElementById('matchStartOverlay').classList.add('hidden');
    // 念のため、終了時リボンなどのUIをすべて綺麗に片付ける
    clearAllEndUI(); 
    // ゲーム全体の進行中フラグをtrueにする
    isGameRunning = true;
    // ゲームオーバーフラグをfalseにする
    isGameOver = false;
    // 一時停止を解除（false）
    isPaused = false;
    // 一時停止ボタンの文字を「一時停止」に設定
    document.getElementById('pauseBtn').textContent = "一時停止";

    // 試合時間のカウントタイマーをスタートする
    startTimer(); 

    // もし1Pモードなら
    if (gameMode === '1P') {
        // P1を生存状態（isActive = true）にする
        p1.isActive = true;
        // P1の画面に最初のブロックを落とす準備をする
        p1.initializeBlock();
        // P1の自動落下タイマーループを始動する
        p1.startLoop();
    // 2Pモードなら
    } else {
        // P1とP2の二人ともを生存状態（isActive = true）にする
        p1.isActive = true;
        p2.isActive = true;
        // 二人の画面にそれぞれ最初のブロックを準備する
        p1.initializeBlock();
        p2.initializeBlock();
        // 二人同時に自動落下タイマーループを始動する
        p1.startLoop();
        p2.startLoop();
    }
}

// 試合中に「リスタート」ボタンを押した時の処理
function restartGame() {
    // P1の落下タイマーや状態を一度クリアして止める
    p1.stopGame();
    // P2の落下タイマーや状態も一度クリアして止める
    p2.stopGame();
    // ゲームの全体進行フラグを止める
    isGameRunning = false;
    // ゲームオーバー状態をリセット
    isGameOver = false;
    // 一時停止も解除
    isPaused = false;
    // 一時停止ボタンのテキストを元に戻す
    document.getElementById('pauseBtn').textContent = "一時停止";
    
    // 中央の対戦開始ポップアップを隠す
    document.getElementById('matchStartOverlay').classList.add('hidden');
    // 画面についている勝敗リボンなどをすべて綺麗に隠す
    clearAllEndUI(); 
    // 試合時間タイマーを0にリセットする
    resetTimer(); 

    // P1の盤面（HTMLテーブル）を真っさらに作り直す
    p1.createStage();
    // もし2Pモードなら
    if (gameMode === '2P') {
        // P2の盤面（HTMLテーブル）も真っさらに作り直す
    p2.createStage();
    }
}

// ゲームを完全に終了して、最初のホーム画面（モード選択）に戻る関数
function endGame() {
    // P1のゲーム動作を強制停止する
    p1.stopGame();
    // P2のゲーム動作を強制停止する
    p2.stopGame();
    // ゲーム全体の進行フラグを止める
    isGameRunning = false;
    // 一時停止を解除
    isPaused = false;
    // カウントタイマーをストップする
    stopTimer(); 

    // 中央の対戦開始ポップアップを隠す
    document.getElementById('matchStartOverlay').classList.add('hidden');
    // 画面についている勝敗リボンなどをすべて隠す
    clearAllEndUI(); 
    // P1の速度選択セレクトボックスの見た目を、上から2番目の初期値（普通）に戻す
    document.getElementById('p1Speed').selectedIndex = 1;
    // P2の速度選択セレクトボックスの見た目も、上から2番目の初期値（普通）に戻す
    document.getElementById('p2Speed').selectedIndex = 1;
    
    // P1の内部的な落下スピードの数値を初期値（600ms）に戻す
    p1.speed = 600;
    // P2の内部的な落下スピードの数値を初期値（600ms）に戻す
    p2.speed = 600;

    // ゲーム画面を隠して、最初の「ホーム画面（homeScreen）」を表示させる
    showScreen('homeScreen');
}

// ゲームの「一時停止（ポーズ）」と「再開」を切り替える関数
function togglePause() {
    // そもそもゲームが始まっていない、または既にゲームオーバーしている時は一時停止できないので無視する
    if (!isGameRunning || isGameOver) return; 
    
    // 一時停止フラグ（isPaused）の true と false を反転させる
    isPaused = !isPaused;
    // 画面の一時停止ボタンのHTML要素を取得
    const pauseBtn = document.getElementById('pauseBtn');
    
    // 反転した結果、一時停止状態（true）になったのなら
    if (isPaused) {
        // ボタンの文字を「再開」に変える
        pauseBtn.textContent = "再開";
    // 再開状態（false）になったのなら
    } else {
        // ボタンの文字を「一時停止」に戻す
        pauseBtn.textContent = "一時停止";
    }
}

// 「1Pモードで遊ぶ」ボタンが押されたら、1Pモードの準備を実行する
document.getElementById('mode1pBtn').addEventListener('click', () => prepareGame('1P'));
// 「2Pモードで遊ぶ」ボタンが押されたら、2Pモードの準備を実行する
document.getElementById('mode2pBtn').addEventListener('click', () => prepareGame('2P'));

// 一時停止ボタンが押された時の処理
document.getElementById('pauseBtn').addEventListener('click', function() {
    // ポーズ切り替え関数を実行
    togglePause();
    // ボタンの周りに残る選択太枠（フォーカス）を解除して、キーボード操作が奪われないようにする
    this.blur();
});
// 途中で「やり直す（リスタート）」ボタンが押された時の処理
document.getElementById('restartBtn').addEventListener('click', function() {
    // リスタート関数を実行
    restartGame();
    // ボタンのフォーカスを解除
    this.blur();
});
// 途中で「ホームへ」ボタンが押された時の処理
document.getElementById('quitBtn').addEventListener('click', function() {
    // ゲーム終了関数を実行
    endGame();
    // ボタンのフォーカスを解除
    this.blur();
});

// ゲームオーバー後のメニュー内にある「もう一度遊ぶ」ボタンの処理
document.getElementById('finalRetryBtn').addEventListener('click', function() {
    // リスタートと同じリセット処理を実行
    restartGame(); 
    // ボタンのフォーカスを解除
    this.blur();
});
// ゲームオーバー後のメニュー内にある「ホームに戻る」ボタンの処理
document.getElementById('finalEndBtn').addEventListener('click', function() {
    // ホーム画面に戻る終了処理を実行
    endGame(); 
    // ボタンのフォーカスを解除
    this.blur();
});

// P1側の「準備完了」ボタンが押された時の処理
document.getElementById('p1ReadyBtn').addEventListener('click', function() {
    // P1のスピードを読み取って準備完了シグナルを送る
    playerSignalReady(p1, 'p1Speed');
    // ボタンのフォーカスを解除
    this.blur();
});
// P2側の「準備完了」ボタンが押された時の処理
document.getElementById('p2ReadyBtn').addEventListener('click', function() {
    // P2のスピードを読み取って準備完了シグナルを送る
    playerSignalReady(p2, 'p2Speed');
    // ボタンのフォーカスを解除
    this.blur();
});

// 中央に出現した最終「対戦開始！」ボタンが押された時の処理
document.getElementById('matchStartBtn').addEventListener('click', function() {
    // 実際の試合（落下タイマー等）をスタートさせる
    startTheMatch();
    // ボタンのフォーカスを解除
    this.blur();
});

// キーボードのキーが「単発でカチッと押された瞬間」だけを感知するイベントリスナー
window.addEventListener('keydown', function(e) {
    // ゲームオーバー中、またはゲームが始まっていない、または一時停止中ならキー操作をすべて無視
    if (isGameOver || !isGameRunning || isPaused) return;

    // ゲーム中にブラウザが勝手に上下左右にガタガタスクロールするのを防ぐ処理
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        // ブラウザ本来のスクロール挙動を禁止する
        e.preventDefault();
    }

    // 押されたキーの名前を変数に保存
    const key = e.key;

    // プレイヤー1（P1）が生存・操作可能な場合
    if (p1.isActive) {
        // 現在「1Pモード」で遊んでいる場合
        if (gameMode === '1P') {
            // 押されたキーの種類に応じて条件分岐
            switch(key) {
                // 『a』『A』『左矢印』なら、P1を左に1マス動かす
                case 'a': case 'A': case 'ArrowLeft':  p1.move(-1); break;
                // 『d』『D』『右矢印』なら、P1を右に1マス動かす
                case 'd': case 'D': case 'ArrowRight': p1.move(1);  break;
                // 『s』『S』『下矢印』なら、下に障害物がなければ1マス強制で落下させる（ソフトドロップ）
                case 's': case 'S': case 'ArrowDown':  if (p1.fallJudge()) p1.fall(); break;
                // 『w』『W』『上矢印』なら、P1のブロックを90度回転させる
                case 'w': case 'W': case 'ArrowUp':    p1.rotate(); break;
            }
        // 現在「2P対戦モード」で遊んでいる場合
        } else {
            // 2PモードのP1は、P2にキーを譲るため『WASD』のみで操作する制限をかける
            switch(key) {
                // 『a』または『A』なら、左に1マス動かす
                case 'a': case 'A': p1.move(-1); break;
                // 『d』または『D』なら、右に1マス動かす
                case 'd': case 'D': p1.move(1);  break;
                // 『s』または『S』なら、下に隙間があれば1マス落とす
                case 's': case 'S': if (p1.fallJudge()) p1.fall(); break;
                // 『w』または『W』なら、ブロックを回転させる
                case 'w': case 'W': p1.rotate(); break;
            }
        }
    }

    // 2P対戦モードであり、かつプレイヤー2（P2）が生存・操作可能な場合
    if (gameMode === '2P' && p2.isActive) {
        // P2は右側のキーボード位置になる『矢印キー』のみで操作する
        switch(key) {
            // 『左矢印キー』なら、P2を左に1マス動かす
            case 'ArrowLeft':  p2.move(-1); break;
            // 『右矢印キー』なら、P2を右に1マス動かす
            case 'ArrowRight': p2.move(1);  break;
            // 『下矢印キー』なら、下に隙間があればP2を1マス落とす
            case 'ArrowDown':  if (p2.fallJudge()) p2.fall(); break;
            // 『上矢印キー』なら、P2のブロックを回転させる
            case 'ArrowUp':    p2.rotate(); break;
        }
    }
});
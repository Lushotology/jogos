let wakeLockSentinel = null;
let game =
JSON.parse(localStorage.getItem("game")) ||
{
    players:4,
    startingLife:40,
    turn:1,
    history:[],
    undoStack:[],
    lives:[40,40,40,40],
    commander:{
        0:[0,0,0,0],
        1:[0,0,0,0],
        2:[0,0,0,0],
        3:[0,0,0,0]
    }
};

function save(){

    localStorage.setItem(
        "game",
        JSON.stringify(game)
    );

}

async function aplicarWakeLock(ativo){

    if(
        !("wakeLock" in navigator)
    ){
        return;
    }

    try{

        if(ativo){

            if(
                !wakeLockSentinel &&
                document.visibilityState === "visible"
            ){

                wakeLockSentinel =
                await navigator.wakeLock
                .request("screen");

                wakeLockSentinel
                .addEventListener(
                    "release",
                    ()=>{

                        wakeLockSentinel =
                        null;

                    }
                );

            }

        }else{

            if(wakeLockSentinel){

                const lock =
                wakeLockSentinel;

                wakeLockSentinel =
                null;

                await lock.release();

            }

        }

    }catch(err){

        console.error(err);

        wakeLockSentinel =
        null;

    }

}

document.addEventListener(
    "visibilitychange",
    ()=>{

        if(
            document.visibilityState === "visible"
        ){

            aplicarWakeLock(true);

        }

    }
);

let wakeLockEnabled =
JSON.parse(
    localStorage.getItem(
        "wakeLockEnabled"
    )
) || false;

function atualizarWakeLockButton(){

    const btn =
    document.getElementById(
        "wakeLockButton"
    );

    if(!btn) return;

    btn.textContent =
    wakeLockEnabled
        ? "Tela Sempre Ligada: ON"
        : "Tela Sempre Ligada: OFF";

}

async function toggleWakeLock(){

    wakeLockEnabled =
    !wakeLockEnabled;

    localStorage.setItem(
        "wakeLockEnabled",
        JSON.stringify(
            wakeLockEnabled
        )
    );

    atualizarWakeLockButton();

    await aplicarWakeLock(
        wakeLockEnabled
    );

}

function snapshot(){

    game.undoStack.push(

        JSON.stringify({

            lives:[...game.lives],

            commander:JSON.parse(
                JSON.stringify(game.commander)
            ),

            turn:game.turn

        })

    );

    if(game.undoStack.length > 50){

        game.undoStack.shift();

    }

}

function render(){

    const board =
    document.getElementById("board");

    board.innerHTML = "";

    if(game.players === 2){

        board.style.gridTemplateColumns = "1fr";
        board.style.gridTemplateRows = "1fr 1fr";

        board.appendChild(
            createPlayer(0,true)
        );

        board.appendChild(
            createPlayer(1,false)
        );

    }

    else if(game.players === 3){

        board.style.gridTemplateColumns =
        "1fr 1fr";

        board.style.gridTemplateRows =
        "1fr 1fr";

        board.appendChild(
            createPlayer(0,true)
        );

        board.appendChild(
            createPlayer(1,true)
        );

        const p =
        createPlayer(2,false);

        p.style.gridColumn = "1 / 3";

        board.appendChild(p);

    }

    else{

        board.style.gridTemplateColumns =
        "1fr 1fr";

        board.style.gridTemplateRows =
        "1fr 1fr";

        board.appendChild(
            createPlayer(0,true)
        );

        board.appendChild(
            createPlayer(1,true)
        );

        board.appendChild(
            createPlayer(2,false)
        );

        board.appendChild(
            createPlayer(3,false)
        );

    }

    save();

}

function createPlayer(id,rotate){

    const p=document.createElement("div");

    p.className=
    `player p${id} ${rotate?'rotated':''}`;

    if(game.lives[id] <= 0){
    p.classList.add("dead");

    
}

    p.innerHTML=`

    <div class="zone left"></div>

    <div class="zone right"></div>

    <div class="player-content player-${id}">

        <div class="life">
            ${game.lives[id]}
        </div>

        <div
        class="name"
        onclick="event.stopPropagation();openCommander(${id})"
        style="cursor:pointer;">

            Jogador ${id+1}

        </div>

    </div>

    

    `;

    

let holdTimeout = null;
let repeatInterval = null;

const left =
p.querySelector(".left");

const right =
p.querySelector(".right");


left.onclick = () =>
    changeLife(id, -1);

right.onclick = () =>
    changeLife(id, 1);

left.addEventListener("touchstart", () => {
    holdTimeout = setTimeout(() => {
        repeatInterval = setInterval(() => {
            changeLife(id, -1);
        }, 100);
    }, 500);
});

right.addEventListener("touchstart", () => {
    holdTimeout = setTimeout(() => {
        repeatInterval = setInterval(() => {
            changeLife(id, 1);
        }, 100);
    }, 500);
});

left.addEventListener("touchend", () => {
    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);
});

right.addEventListener("touchend", () => {
    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);
});

left.addEventListener("touchcancel", () => {
    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);
});

right.addEventListener("touchcancel", () => {
    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);
});


left.addEventListener("touchcancel", () => {

    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);

});

right.addEventListener("touchcancel", () => {

    clearTimeout(holdTimeout);
    clearInterval(repeatInterval);

});

    return p;

}


function bindLifeControl(element, id, value) {

    let holdTimeout;
    let repeatInterval;
    let repeated = false;
    let pointerActive = false;

    function clearTimers() {
        clearTimeout(holdTimeout);
        clearInterval(repeatInterval);
    }

    element.addEventListener("pointerdown", (e) => {

        if (pointerActive) return;

        e.preventDefault();

        pointerActive = true;
        repeated = false;

        element.setPointerCapture(e.pointerId);

        holdTimeout = setTimeout(() => {

            repeated = true;

            changeLife(id, value);

            repeatInterval = setInterval(() => {
                changeLife(id, value);
            }, 120);

        }, 350);

    });

    element.addEventListener("pointerup", () => {

        if (!pointerActive) return;

        clearTimers();

        if (!repeated) {
            changeLife(id, value);
        }

        pointerActive = false;

    });

    element.addEventListener("pointercancel", () => {

        clearTimers();
        pointerActive = false;

    });

}


function changeLife(id,value){

    snapshot();

    game.lives[id]+=value;

    game.history.unshift(
        `Jogador ${id+1}: ${value>0?'+':''}${value}`
    );

    render();

}

function setPlayers(num){

    game.players=num;

    game.lives =
    game.lives.slice(0,num);

    while(game.lives.length < num){

        game.lives.push(
            game.startingLife
        );

    }

    render();

    save();

    closeSetup();

}

function setLife(value){

    snapshot();

    game.startingLife=value;

    for(
        let i=0;
        i<game.players;
        i++
    ){

        game.lives[i]=value;

    }

    render();

}

function passTurn(){

    snapshot();

    game.turn++;

    if(game.turn>game.players){

        game.turn=1;

    }

    render();

}

function undo(){

    if(game.undoStack.length===0)
    return;

    const last=
    JSON.parse(
        game.undoStack.pop()
    );

    game.lives=last.lives;

    game.commander=last.commander;

    game.turn=last.turn;

    render();

}

function resetMatch(){

    snapshot();

    game.lives=
    Array(game.players)
    .fill(game.startingLife);

    game.history=[];

    game.turn=1;

    render();

}

function rollD20(){

    alert(
        Math.floor(
            Math.random()*20
        )+1
    );

}

function openHistory(){

    const div=
    document.getElementById(
        "historyContent"
    );

    div.innerHTML="";

    game.history.forEach(h=>{

        div.innerHTML +=
        `<div class="history-item">${h}</div>`;

    });

    historyModal.style.display =
    "flex";

}

let commanderPlayer=0;

function openCommander(player){

    commanderPlayer=player;

    document.getElementById(
        "commanderTitle"
    ).innerText=
    `Commander Damage - Jogador ${player+1}`;

    let html="";

    for(
        let i=0;
        i<game.players;
        i++
    ){

        if(i===player){
            continue;
        }

        let value =
        game.commander[player][i];

        html += `

        <div class="cd-row">

            <span>
                Jogador ${i+1}
            </span>

            <div class="cd-controls">

                <button
                onclick="changeCommander(${player},${i},-1)">
                    -
                </button>

                <b>${value}</b>

                <button
                onclick="changeCommander(${player},${i},1)">
                    +
                </button>

            </div>

        </div>

        `;
    }

    document.getElementById(
        "commanderContent"
    ).innerHTML = html;

    commanderModal.style.display =
    "flex";

}

function changeCommander(
    player,
    from,
    val
){

    snapshot();

    game.commander[player][from]+=val;

    if(
        game.commander[player][from] < 0
    ){

        game.commander[player][from] = 0;

    }

    openCommander(player);

    save();

}

function closeCommander(){

    commanderModal.style.display=
    "none";

}

function openMenu(){

    menuModal.style.display=
    "flex";

}

function closeMenu(){

    menuModal.style.display=
    "none";

}

function openSetup(){

    setupModal.style.display=
    "flex";

}

function closeSetup(){

    setupModal.style.display=
    "none";

}

function closeHistory(){

    historyModal.style.display=
    "none";

}

function sortearPrimeiroJogador(){

    const players =
    document.querySelectorAll(
        ".player"
    );

    players.forEach(p =>
        p.classList.remove(
            "player-starting"
        )
    );

    const escolhido =
    Math.floor(
        Math.random()*game.players
    );

    let vezes = 0;

    const animacao =
    setInterval(()=>{

        players.forEach(p =>
            p.classList.remove(
                "player-starting"
            )
        );

        const aleatorio =
        Math.floor(
            Math.random()*game.players
        );

        players[aleatorio]
        .classList.add(
            "player-starting"
        );

        vezes++;

        if(vezes >= 15){

            clearInterval(animacao);

            players.forEach(p =>
                p.classList.remove(
                    "player-starting"
                )
            );

            players[escolhido]
            .classList.add(
                "player-starting"
            );

            setTimeout(()=>{

                players[escolhido]
                .classList.remove(
                    "player-starting"
                );

            },5000);

        }

    },100);

}


render();

window.addEventListener(
    "load",
    async ()=>{

        atualizarWakeLockButton();

        if(
            wakeLockEnabled
        ){

            await aplicarWakeLock(
                true
            );

        }

    }
);
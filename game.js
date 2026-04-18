const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const objectionImg = new Image();
objectionImg.src = 'elements/6.png';


const bgm = new Audio('elements/Phoenix Wright Trials and Tribulations OST - Phoenix Wright ~ Objection 2004.mp3');
bgm.loop = true;
bgm.volume = 0.2;

const pursuitBgm = new Audio('elements/Phoenix Wright Ace Attorney OST - Pressing Pursuit ~ Cornered.mp3');
pursuitBgm.loop = true;
pursuitBgm.volume = 0.2;

const STATES = {
    TITLE: 0,
    INTRO: 1,
    FLASH_TESTIMONY: 2,
    VANCE_TESTIMONY: 3,
    FLASH_CROSS: 4,
    PRE_CROSS_DIALOGUE: 5,
    CROSS_EXAMINATION: 6,
    EVIDENCE: 7,
    GAME_OVER: 8,
    VICTORY: 9,
    DIALOGUE_POST_EVIDENCE: 10
};

let currentState = STATES.TITLE;
let maxHealth = 5;
let currentHealth = maxHealth;

let isMusicMuted = false;

let textCharIndex = 0;
let textAccumulator = 0;
let lastTime = 0;
const TEXT_SPEED = 20;

function resetTyping() {
    textCharIndex = 0;
    textAccumulator = 0;
}

const chars = {
    prosecutor: { color: '#dc2626', name: 'Pros. Grimm', img: new Image() },
    defense: { color: '#2563eb', name: 'Defense', img: new Image() },
    judge: { color: '#000000', name: 'Judge', img: new Image() },
    witness: { color: '#16a34a', name: 'Vance', img: new Image(), zoomBody: true },
    detective: { color: '#ca8a04', name: 'Det. Steele', img: new Image(), zoomBody: true }
};

chars.witness.img.src = 'elements/1.png';
chars.defense.img.src = 'elements/2.png';
chars.prosecutor.img.src = 'elements/3.png';
chars.judge.img.src = 'elements/4.png';
chars.detective.img.src = 'elements/5.png';

const evidence = [
    { id: 'autopsy', name: 'Autopsy Report', desc: 'Victim: Sen. Sterling. TOD: 10:00 PM. COD: Single bullet to heart.' },
    { id: 'pistol', name: "Bruno's Pistol", desc: 'Murder weapon. 9mm handgun. Found in Bruno’s hand at the scene.' },
    { id: 'photo', name: 'Crime Scene Photo', desc: 'Door locked from inside. Air vent above desk has loosened screws.' },
    { id: 'silencer', name: 'Silencer', desc: 'Hidden in air vent. Traces of gunshot residue match Bruno’s pistol.' },
    { id: 'footage', name: 'Security Footage', desc: 'Bruno runs into office at 10:05 PM. No one else enters/leaves.' }
];

const testimony = [
    { text: "Witness: 'I was mopping the hallway outside the Senator's private office. It was a quiet night.'", speaker: chars.witness },
    { text: "Witness: 'At exactly 10:05 PM, I saw the bodyguard, Bruno, sprinting down the hall in a panic.'", speaker: chars.witness },
    { text: "Witness: 'He burst through the office door. The moment he stepped inside, I heard a massive, deafening BANG!'", speaker: chars.witness },
    { text: "Witness: 'The sound of the gunshot echoed down the hall. I ran over, peeked inside, and saw Bruno holding the smoking gun.'", speaker: chars.witness }
];

const correctContradiction = { statementIndex: 2, evidenceId: 'silencer' };

const introDialogues = [
    { speaker: chars.judge, text: "Judge: 'Court is now in session for the trial of Mr. Bruno. Is the prosecution ready?'" },
    { speaker: chars.prosecutor, text: "Pros. Grimm: '(Smirks, adjusts glasses) The prosecution is flawless and ready, Your Honor.'" },
    { speaker: chars.defense, text: "Defense: '(Slaps desk) The defense is ready, Your Honor! My client was framed!'" },
    { speaker: chars.judge, text: "Judge: 'Prosecutor Grimm, your opening statement, please.'" },
    { speaker: chars.prosecutor, text: "Pros. Grimm: 'Senator Sterling was investigating a massive corruption ring. Fearing exposure, the mastermind bribed the Senator's own bodyguard—the defendant, Mr. Bruno—to eliminate him.'" },
    { speaker: chars.prosecutor, text: "Pros. Grimm: 'To outline the undisputed facts of this grisly crime, the prosecution calls the lead investigator to the stand.'" },
    { speaker: chars.judge, text: "Judge: 'Very well. Detective Steele, please take the stand.'" },
    { speaker: chars.detective, text: "Det. Steele: '(Salutes) Detective Steele, reporting for duty! The precinct has this case wrapped up tighter than a drum, Your Honor!'" },
    { speaker: chars.judge, text: "Judge: 'Excellent. Please present the court with the preliminary facts of the case, Detective.'" },
    { speaker: chars.detective, text: "Det. Steele: 'Listen closely, folks. The victim is Senator Richard Sterling. Found dead in his private office.'" },
    { speaker: chars.detective, text: "Det. Steele: 'Based on body temperature and rigor mortis, the coroner places the exact time of death at 10:00 PM.'" },
    { speaker: chars.detective, text: "Det. Steele: 'The cause of death was a single 9mm bullet straight to the heart. A clean, professional shot.'" },
    { speaker: chars.detective, text: "Det. Steele: 'The room was locked from the inside. And sitting right there in the middle of the locked room was the defendant, Bruno, holding the murder weapon!'" },
    { speaker: chars.judge, text: "Judge: 'Hmm. The facts seem highly definitive. Are there any actual eyewitnesses to this event?'" },
    { speaker: chars.prosecutor, text: "Pros. Grimm: 'Indeed, Your Honor. The prosecution now calls the night janitor, Mr. Vance, to the stand. He saw the whole thing.'" },
    { speaker: chars.judge, text: "Judge: 'Witness, your testimony, please.'" }
];

const preCrossDialogues = [
    { speaker: chars.judge, text: "Judge: 'A deafening gunshot the moment he entered? That sounds quite definitive. Defense, you may cross-examine the witness.'" },
    { speaker: chars.defense, text: "Defense: '(Internal Monologue: There's a glaring contradiction here. I need to compare his testimony with the evidence in the Court Record!)'" }
];

let introIndex = 0;
let vanceTestimonyIndex = 0;
let preCrossIndex = 0;
let currentStatementIndex = 0;
let uiButtons = [];

let postEvidenceDialogues = [];
let postEvidenceIndex = 0;

let mouseX = 0;
let mouseY = 0;

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouseX = (e.clientX - rect.left) * scaleX;
    mouseY = (e.clientY - rect.top) * scaleY;
});

canvas.addEventListener('mousedown', (e) => {
    handleClick();
});

function handleClick() {
    for (const btn of uiButtons) {
        if (mouseX >= btn.x && mouseX <= btn.x + btn.w &&
            mouseY >= btn.y && mouseY <= btn.y + btn.h) {
            btn.action();
            return;
        }
    }

    if (currentState === STATES.TITLE) {
        currentState = STATES.INTRO;
        introIndex = 0;
        resetTyping();
        bgm.play().catch(e => console.log('Audio play failed: ', e));
        return;
    }

    if (currentState === STATES.GAME_OVER || currentState === STATES.VICTORY) {
        currentState = STATES.TITLE;
        pursuitBgm.pause();
        pursuitBgm.currentTime = 0;
        bgm.pause();
        bgm.currentTime = 0;
        return;
    }

    if (currentState === STATES.INTRO) {
        let fullText = introDialogues[introIndex].text;
        if (textCharIndex < fullText.length) {
            textCharIndex = fullText.length;
            return;
        }
        introIndex++;
        resetTyping();
        if (introIndex >= introDialogues.length) {
            currentState = STATES.FLASH_TESTIMONY;
        }
        return;
    }

    if (currentState === STATES.FLASH_TESTIMONY) {
        currentState = STATES.VANCE_TESTIMONY;
        vanceTestimonyIndex = 0;
        resetTyping();
        return;
    }

    if (currentState === STATES.VANCE_TESTIMONY) {
        let fullText = testimony[vanceTestimonyIndex].text;
        if (textCharIndex < fullText.length) {
            textCharIndex = fullText.length;
            return;
        }
        vanceTestimonyIndex++;
        resetTyping();
        if (vanceTestimonyIndex >= testimony.length) {
            currentState = STATES.FLASH_CROSS;
            bgm.pause();
            bgm.currentTime = 0;
        }
        return;
    }

    if (currentState === STATES.FLASH_CROSS) {
        currentState = STATES.PRE_CROSS_DIALOGUE;
        preCrossIndex = 0;
        resetTyping();
        return;
    }

    if (currentState === STATES.PRE_CROSS_DIALOGUE) {
        let fullText = preCrossDialogues[preCrossIndex].text;
        if (textCharIndex < fullText.length) {
            textCharIndex = fullText.length;
            return;
        }
        preCrossIndex++;
        resetTyping();
        if (preCrossIndex >= preCrossDialogues.length) {
            currentState = STATES.CROSS_EXAMINATION;
            currentHealth = maxHealth;
            currentStatementIndex = 0;
            resetTyping();
        }
        return;
    }

    if (currentState === STATES.CROSS_EXAMINATION) {
        let fullText = testimony[currentStatementIndex].text;
        if (textCharIndex < fullText.length) {
            textCharIndex = fullText.length;
        }
        return;
    }

    if (currentState === STATES.DIALOGUE_POST_EVIDENCE) {
        let d = postEvidenceDialogues[postEvidenceIndex];
        if (d.type && d.type === 'objection') {
            postEvidenceIndex++;
            resetTyping();
            if (checkResult) {
                bgm.pause();
                pursuitBgm.muted = isMusicMuted;
                pursuitBgm.play().catch(e => console.log('Audio play failed: ', e));
            }
            return;
        }

        let fullText = d.text;
        if (textCharIndex < fullText.length) {
            textCharIndex = fullText.length;
            return;
        }
        postEvidenceIndex++;
        resetTyping();
        if (postEvidenceIndex >= postEvidenceDialogues.length) {
            if (checkResult) {
                currentState = STATES.VICTORY;
                pursuitBgm.pause();
                pursuitBgm.currentTime = 0;
            } else {
                currentHealth--;
                if (currentHealth <= 0) {
                    currentState = STATES.GAME_OVER;
                } else {
                    currentState = STATES.CROSS_EXAMINATION;
                    resetTyping();
                }
            }
        }
        return;
    }
}

function draw(timestamp) {
    if (!lastTime) lastTime = timestamp;
    let dt = timestamp - lastTime;
    lastTime = timestamp;

    textAccumulator += dt;
    while (textAccumulator >= TEXT_SPEED) {
        textCharIndex++;
        textAccumulator -= TEXT_SPEED;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    uiButtons = [];

    if (currentState === STATES.TITLE) {
        drawTitleScreen();
    } else if (currentState === STATES.GAME_OVER) {
        drawGameOver();
    } else if (currentState === STATES.VICTORY) {
        drawVictory();
    } else if (currentState === STATES.INTRO) {
        let d = introDialogues[introIndex];
        drawGenericDialogueScene(d.speaker, d.text);
    } else if (currentState === STATES.FLASH_TESTIMONY) {
        drawFlashTestimony();
    } else if (currentState === STATES.VANCE_TESTIMONY) {
        let d = testimony[vanceTestimonyIndex];
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, 40);
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText("WITNESS TESTIMONY", 20, 28);
        drawGenericDialogueScene(d.speaker, d.text);
    } else if (currentState === STATES.FLASH_CROSS) {
        drawFlashCross();
    } else if (currentState === STATES.PRE_CROSS_DIALOGUE) {
        let d = preCrossDialogues[preCrossIndex];
        drawGenericDialogueScene(d.speaker, d.text);
    } else if (currentState === STATES.CROSS_EXAMINATION) {
        let d = testimony[currentStatementIndex];
        ctx.fillStyle = '#14532d';
        ctx.fillRect(0, 0, canvas.width, 40);
        ctx.fillStyle = '#22c55e';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText("CROSS-EXAMINATION", 20, 28);

        drawGenericDialogueScene(d.speaker, d.text);
        drawControls();
    } else if (currentState === STATES.EVIDENCE) {
        drawEvidenceMenu();
    } else if (currentState === STATES.DIALOGUE_POST_EVIDENCE) {
        let d = postEvidenceDialogues[postEvidenceIndex];
        if (d.type && d.type === 'objection') {
            drawObjection();
        } else {
            drawGenericDialogueScene(d.speaker, d.text);
        }
    }

    drawMusicToggle();

    requestAnimationFrame(draw);
}

function drawMusicToggle() {
    const btnW = 45;
    const btnH = 45;
    const btnX = canvas.width - btnW - 10;
    const btnY = 10;

    let isHover = mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY && mouseY <= btnY + btnH;
    ctx.fillStyle = isHover ? '#f59e0b' : '#334155';
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    ctx.fillStyle = '#fff';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isMusicMuted ? 'OFF' : 'ON', btnX + btnW / 2, btnY + btnH / 2 + 5);
    ctx.textAlign = 'left';

    uiButtons.push({
        x: btnX, y: btnY, w: btnW, h: btnH, action: () => {
            isMusicMuted = !isMusicMuted;
            bgm.muted = isMusicMuted;
            pursuitBgm.muted = isMusicMuted;
        }
    });
}

function drawTitleScreen() {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 48px serif';
    ctx.textAlign = 'center';
    ctx.fillText('TURNABOUT ASSASSIN', canvas.width / 2, canvas.height / 2 - 20);

    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Click to Start', canvas.width / 2, canvas.height / 2 + 40);
    ctx.textAlign = 'left';
}

function drawFlashTestimony() {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 50px serif';
    ctx.textAlign = 'center';
    ctx.fillText('WITNESS TESTIMONY', canvas.width / 2, canvas.height / 2);

    ctx.fillStyle = 'black';
    ctx.font = '24px sans-serif';
    ctx.fillText('(Click to begin)', canvas.width / 2, canvas.height / 2 + 60);
    ctx.textAlign = 'left';
}

function drawFlashCross() {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 50px serif';
    ctx.textAlign = 'center';
    ctx.fillText('CROSS-EXAMINATION', canvas.width / 2, canvas.height / 2);

    ctx.fillStyle = 'black';
    ctx.font = '24px sans-serif';
    ctx.fillText('(Click to begin)', canvas.width / 2, canvas.height / 2 + 60);
    ctx.textAlign = 'left';
}

function drawGenericDialogueScene(spkr, text) {
    ctx.fillStyle = '#a1a1aa';
    ctx.fillRect(0, 0, canvas.width, canvas.height / 2 + 50);

    let hasCustomImage = false;

    if (spkr.img && spkr.img.complete && spkr.img.naturalWidth !== 0) {
        hasCustomImage = true;
        let sWidth = spkr.img.naturalWidth;
        let sHeight = spkr.img.naturalHeight;
        if (spkr.zoomBody) {
            sHeight = sHeight * 0.55;
        }
        
        let h = 250;
        let w = (sWidth / sHeight) * h;
        if (w > 400) { w = 400; h = (sHeight / sWidth) * w; }
        ctx.drawImage(spkr.img, 0, 0, sWidth, sHeight, canvas.width / 2 - w / 2, 350 - h, w, h);
    }

    if (!hasCustomImage) {
        ctx.fillStyle = spkr.color;
        ctx.fillRect(canvas.width / 2 - 75, 100, 150, 250);

        if (spkr.name === 'Vance' && currentState === STATES.DIALOGUE_POST_EVIDENCE && checkResult && postEvidenceIndex >= 6) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(canvas.width / 2 + 30, 130, 15, 25);
            ctx.fillRect(canvas.width / 2 - 45, 160, 15, 25);
            ctx.fillRect(canvas.width / 2 + 40, 180, 15, 25);
        }

        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(canvas.width / 2 - 30, 130, 60, 20);
    }

    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 300, canvas.width, 100);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(20, 380, canvas.width - 40, 140);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 380, canvas.width - 40, 140);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(30, 350, 150, 30);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(spkr.name, 40, 372);

    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    wrapText(ctx, text, 40, 420, canvas.width - 80, 28);

    if (currentState === STATES.CROSS_EXAMINATION || currentState === STATES.DIALOGUE_POST_EVIDENCE) {
        drawHealthBar();
    }
}

function drawHealthBar() {
    const barWidth = 200;
    const barHeight = 20;
    const startX = canvas.width - barWidth - 20;
    const startY = 50;

    ctx.fillStyle = '#000';
    ctx.fillRect(startX, startY, barWidth, barHeight);

    const healthPcnt = currentHealth / maxHealth;
    ctx.fillStyle = healthPcnt > 0.4 ? '#22c55e' : '#ef4444';
    ctx.fillRect(startX, startY, barWidth * healthPcnt, barHeight);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(startX, startY, barWidth, barHeight);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Guilt Meter', startX - 110, startY + 15);
}

function drawControls() {
    if (currentState !== STATES.CROSS_EXAMINATION) return;

    const btnY = 530;

    createButton('<- Prev', 40, btnY, 100, 40, () => {
        if (currentStatementIndex > 0) {
            currentStatementIndex--;
            resetTyping();
        }
    });

    createButton('Next ->', 160, btnY, 100, 40, () => {
        if (currentStatementIndex < testimony.length - 1) {
            currentStatementIndex++;
            resetTyping();
        }
    });

    createButton('EVIDENCE', canvas.width - 160, btnY, 120, 40, () => {
        currentState = STATES.EVIDENCE;
    }, '#ef4444');
}

function drawEvidenceMenu() {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const bx = 30;
    const by = 25;
    const bw = 740;
    const bh = 550;

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(bx, by, bw, bh);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Court Record (Evidence)', bx + 20, by + 40);

    createButton('X', bx + bw - 40, by + 10, 30, 30, () => {
        currentState = STATES.CROSS_EXAMINATION;
    }, '#ef4444');

    for (let i = 0; i < evidence.length; i++) {
        let ev = evidence[i];
        let itemY = by + 65 + (i * 90);

        ctx.fillStyle = '#334155';
        ctx.fillRect(bx + 20, itemY, bw - 40, 80);

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(ev.name, bx + 100, itemY + 30);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px sans-serif';
        let oldCharIndex = textCharIndex;
        textCharIndex = 99999;
        wrapText(ctx, ev.desc, bx + 100, itemY + 55, bw - 200, 20);
        textCharIndex = oldCharIndex;

        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(bx + 30, itemY + 15, 60, 50);

        ctx.fillStyle = '#000';
        ctx.font = '24px sans-serif';
        let icon = '📄';
        if (ev.id === 'pistol') icon = '🔫';
        if (ev.id === 'photo') icon = '📷';
        if (ev.id === 'silencer') icon = '🔇';
        if (ev.id === 'footage') icon = '📼';

        ctx.fillText(icon, bx + 45, itemY + 48);

        createButton('Present', bx + bw - 110, itemY + 20, 80, 40, () => {
            presentEvidence(ev.id);
        }, '#dc2626');
    }
}

let checkResult = false;

function presentEvidence(evId) {
    currentState = STATES.DIALOGUE_POST_EVIDENCE;
    postEvidenceIndex = 0;
    resetTyping();
    if (currentStatementIndex === correctContradiction.statementIndex && evId === correctContradiction.evidenceId) {
        checkResult = true;
        postEvidenceDialogues = [
            { speaker: chars.defense, text: "Defense: 'Mr. Vance, you stated you saw my client run into the room at 10:05 PM.'" },
            { speaker: chars.witness, text: "Vance: 'That is correct, sir. The security footage proves it.'" },
            { speaker: chars.defense, text: "Defense: 'And you claim that the moment he stepped inside, you heard a massive, deafening BANG?'" },
            { speaker: chars.witness, text: "Vance: 'Yes. It terrified me. I nearly dropped my mop.'" },
            { type: "objection" },
            { speaker: chars.defense, text: "Defense: 'Mr. Vance, your testimony is completely physically impossible!'" },
            { speaker: chars.witness, text: "Vance: '(Flinches) W-What?!'" },
            { speaker: chars.defense, text: "Defense: '(Points to the court) TAKE THAT!'" },
            { speaker: chars.defense, text: "Defense: 'You claim you heard a deafening gunshot echoing down the hall. But this Silencer was recovered from the crime scene!'" },
            { speaker: chars.defense, text: "Defense: 'Forensics confirms it was attached to the murder weapon when it was fired! If the gun was silenced, there is absolutely NO WAY you heard a \"massive BANG\"!'" },
            { speaker: chars.prosecutor, text: "Pros. Grimm: '(Slams desk) OBJECTION! The defendant obviously removed the silencer before the janitor looked inside!'" },
            { speaker: chars.defense, text: "Defense: 'OBJECTION! That's impossible, Prosecutor Grimm! Look at where the silencer was found!'" },
            { speaker: chars.defense, text: "Defense: 'It was found hidden inside the air vent on the ceiling! The defendant, Bruno, was caught immediately by the police. He wouldn't have had the time to unscrew an air vent, hide the silencer, screw it back, and then stand there holding the gun!'" },
            { speaker: chars.judge, text: "Judge: '(Eyes widen) Order! Order! If the defendant didn't hide the silencer... who did?!'" },
            { speaker: chars.defense, text: "Defense: 'There is only one person who could have hidden that silencer in the vent, Your Honor. The person who used the vent to escape!'" },
            { speaker: chars.defense, text: "Defense: '(Points fiercely at the witness) The real assassin—the man standing on the witness stand right now!'" },
            { speaker: chars.witness, text: "Vance: '(Grips the witness stand, sweating profusely) G-Ghk...! Nonsense! I was in the hallway!'" },
            { speaker: chars.defense, text: "Defense: 'Were you? The autopsy report states the Senator died at 10:00 PM. But Bruno didn't enter the room until 10:05 PM!'" },
            { speaker: chars.defense, text: "Defense: 'The Senator was already dead for five minutes before my client even opened the door!'" },
            { speaker: chars.prosecutor, text: "Pros. Grimm: '(Grasps his chest in shock) Gah...!'" },
            { speaker: chars.defense, text: "Defense: 'You assassinated the Senator at 10:00 PM using the silenced pistol you stole from Bruno's locker! You locked the door from the inside, hid the silencer in the vent, and crawled up into the ductwork to escape!'" },
            { speaker: chars.defense, text: "Defense: 'When Bruno heard the thud of the Senator's body and ran in at 10:05 PM, you were already in the ceiling, watching him pick up his planted gun!'" },
            { speaker: chars.witness, text: "Vance: '(Starts shaking violently, clutching his head) No... NO! I planned it perfectly! It was a flawless hit! The corrupt old fool got what was coming to him, and the meathead bodyguard was the perfect fall guy! HOW DID YOU DEDUCE THIS?!'" },
            { speaker: chars.judge, text: "Judge: '(Bangs Gavel) Order in the court! Bailiff, arrest this man immediately!'" },
            { speaker: chars.judge, text: "Judge: 'Well... this has been an unprecedented turn of events. Prosecutor Grimm, do you have any further objections?'" },
            { speaker: chars.prosecutor, text: "Pros. Grimm: '(Adjusts glasses, looking defeated) ...The prosecution concedes, Your Honor.'" },
            { speaker: chars.judge, text: "Judge: 'Very well. The truth has been brought to light today thanks to the brilliant deduction of the defense. It is clear the defendant was merely a pawn in a much darker game of political assassination.'" },
            { speaker: chars.judge, text: "Judge: 'This court finds the defendant, Bruno... NOT GUILTY.'" }
        ];
    } else {
        checkResult = false;
        postEvidenceDialogues = [
            { type: "objection" },
            { speaker: chars.judge, text: "Judge: 'I see absolutely no contradiction here, defense. Penalty!'" },
            { speaker: chars.prosecutor, text: "Pros. Grimm: 'Hmph. A pathetic attempt at dragging out the trial.'" }
        ];
    }
}

function drawObjection() {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (objectionImg.complete && objectionImg.naturalWidth !== 0) {
        let h = 400;
        let w = (objectionImg.naturalWidth / objectionImg.naturalHeight) * h;
        if (w > canvas.width - 40) {
            w = canvas.width - 40;
            h = (objectionImg.naturalHeight / objectionImg.naturalWidth) * w;
        }
        ctx.drawImage(objectionImg, canvas.width / 2 - w / 2, canvas.height / 2 - h / 2 - 30, w, h);
    } else {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 100px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('OBJECTION!', canvas.width / 2, canvas.height / 2);
    }

    ctx.fillStyle = 'black';
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('(Click to continue)', canvas.width / 2, canvas.height / 2 + 60);
    ctx.textAlign = 'left';
}

function drawGameOver() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 64px serif';
    ctx.textAlign = 'center';
    ctx.fillText('GUILTY', canvas.width / 2, canvas.height / 2);

    ctx.fillStyle = '#fff';
    ctx.font = '24px sans-serif';
    ctx.fillText('The judge has handed down a guilty verdict.', canvas.width / 2, canvas.height / 2 + 50);
    ctx.fillText('Click anywhere to Restart Case', canvas.width / 2, canvas.height / 2 + 90);
    ctx.textAlign = 'left';
}

function drawVictory() {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 64px serif';
    ctx.textAlign = 'center';
    ctx.fillText('NOT GUILTY', canvas.width / 2, canvas.height / 2);

    ctx.fillStyle = '#000';
    ctx.font = '24px sans-serif';
    ctx.fillText('You proved your client\'s innocence!', canvas.width / 2, canvas.height / 2 + 50);
    ctx.fillText('Click anywhere to Play Again', canvas.width / 2, canvas.height / 2 + 90);
    ctx.textAlign = 'left';
}

function createButton(text, x, y, w, h, action, bgColor = '#334155') {
    let isHover = mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
    ctx.fillStyle = isHover ? '#f59e0b' : bgColor;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + w / 2, y + h / 2 + 6);
    ctx.textAlign = 'left';

    uiButtons.push({ x, y, w, h, action });
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
    let words = text.split(' ');
    let line = '';
    let lines = [];

    for (let n = 0; n < words.length; n++) {
        let testLine = line + words[n] + ' ';
        let metrics = context.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            lines.push(line);
            line = words[n] + ' ';
        }
        else {
            line = testLine;
        }
    }
    lines.push(line);

    let charsDrawn = 0;
    for (let i = 0; i < lines.length; i++) {
        let currentLine = lines[i];
        let lineLength = currentLine.length;

        if (textCharIndex >= charsDrawn + lineLength) {
            context.fillText(currentLine, x, y + (i * lineHeight));
            charsDrawn += lineLength;
        } else {
            let charsToDraw = textCharIndex - charsDrawn;
            if (charsToDraw > 0) {
                context.fillText(currentLine.substring(0, charsToDraw), x, y + (i * lineHeight));
            }
            break;
        }
    }
}

requestAnimationFrame(draw);

const unpressedArrows = {
    'ArrowUp': '⇧', 'ArrowDown': '⇩', 'ArrowLeft': '⇦', 'ArrowRight': '⇨'
};

const pressedArrows = {
    'ArrowUp': '⬆', 'ArrowDown': '⬇', 'ArrowLeft': '⬅', 'ArrowRight': '➡'
};

const possibleArrows = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const inputSound = new Audio(''); 

let stratagemData = [];
let currentSequence = [];
let currentIndex = 0;
let timerInterval = null;
let timeElapsed = 0;
let score = 0;
let isTiming = false;
let isGameOver = false;
let isChallengeMode = false; 
let isInfiniteMode = false;  
let hasStarted = false; 
let currentSelectedId = 'infinite'; 

let bestTimes = JSON.parse(localStorage.getItem('stratagemBestTimes')) || {};

let beltElement = null;
const arrowStep = 85; 
const startOffset = 390; 

const displayElement = document.getElementById('arrow-display');
const timeDisplay = document.getElementById('time-display');
const scoreDisplay = document.getElementById('score-display');
const scoreWrapper = document.getElementById('score-wrapper');
const bestTimeDisplay = document.getElementById('best-time-display'); 
const bestTimeWrapper = document.getElementById('best-time-wrapper'); 
const resetBtn = document.getElementById('reset-btn');

// Custom Dropdown Elements
const dropdownSelected = document.getElementById('dropdown-selected');
const dropdownMenu = document.getElementById('dropdown-menu');
const dropdownSearch = document.getElementById('dropdown-search');
const dropdownList = document.getElementById('dropdown-list');

fetch('stratagems.json')
    .then(response => response.json())
    .then(data => {
        stratagemData = data;
        populateCustomDropdown();
        loadStratagem('infinite'); 
    })
    .catch(error => console.error("Error loading JSON:", error));

function populateCustomDropdown() {
    dropdownList.innerHTML = ''; 

    dropdownList.appendChild(createDropdownItem('infinite', '20 Second Challenge (Infinite)', null));
    dropdownList.appendChild(createDropdownItem('challenge', 'Stratagem Hero Arcade', null));

    stratagemData.forEach(strat => {
        const imgSrc = strat.image ? 'assets/' + encodeURIComponent(strat.image) : null;
        dropdownList.appendChild(createDropdownItem(strat.id, strat.name, imgSrc));
    });
}

function createDropdownItem(id, name, imgSrc) {
    const div = document.createElement('div');
    div.className = 'dropdown-item';
    div.dataset.id = id;
    div.dataset.name = name.toLowerCase(); 

    if (imgSrc) {
        let img = document.createElement('img');
        img.src = imgSrc;
        div.appendChild(img);
    } else {
        let spacer = document.createElement('div');
        spacer.style.width = '32px';
        spacer.style.height = '32px';
        div.appendChild(spacer);
    }

    let span = document.createElement('span');
    span.innerText = name;
    div.appendChild(span);

    div.addEventListener('click', () => {
        currentSelectedId = id;
        dropdownSelected.innerHTML = div.innerHTML; 
        dropdownMenu.classList.remove('show');
        dropdownSearch.value = ''; 
        filterDropdown(''); 
        
        loadStratagem(id);
    });

    if (id === 'infinite') {
        dropdownSelected.innerHTML = div.innerHTML;
    }

    return div;
}

dropdownSelected.addEventListener('click', () => {
    dropdownMenu.classList.toggle('show');
    if (dropdownMenu.classList.contains('show')) {
        dropdownSearch.focus(); 
    }
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.custom-dropdown')) {
        dropdownMenu.classList.remove('show');
    }
});

dropdownSearch.addEventListener('input', (e) => {
    filterDropdown(e.target.value.toLowerCase());
});

function filterDropdown(filterText) {
    const items = document.querySelectorAll('.dropdown-item');
    items.forEach(item => {
        if (item.dataset.name.includes(filterText)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

function loadStratagem(id, isNextInChallenge = false) {
    isChallengeMode = (id === 'challenge');
    isInfiniteMode = (id === 'infinite');
    displayElement.innerHTML = ''; 
    beltElement = null;

    if (isChallengeMode || isInfiniteMode) {
        scoreWrapper.style.display = 'block';
        bestTimeWrapper.style.display = 'none';
    } else {
        scoreWrapper.style.display = 'none';
        bestTimeWrapper.style.display = 'block';
        const savedBest = bestTimes[id];
        bestTimeDisplay.innerText = savedBest ? savedBest.toFixed(2) : "--";
    }

    if (isInfiniteMode) {
        displayElement.classList.add('infinite'); 
        
        beltElement = document.createElement('div');
        beltElement.classList.add('belt');
        displayElement.appendChild(beltElement);
        beltElement.style.transform = `translateX(${startOffset}px)`; 
        
        currentSequence = Array.from({length: 16}, () => possibleArrows[Math.floor(Math.random() * possibleArrows.length)]);
        
        currentSequence.forEach(direction => {
            let span = document.createElement('span');
            span.classList.add('arrow');
            span.innerText = unpressedArrows[direction]; 
            beltElement.appendChild(span);
        });
    } else {
        displayElement.classList.remove('infinite');
        if (isChallengeMode) {
            const randomStrat = stratagemData[Math.floor(Math.random() * stratagemData.length)];
            currentSequence = randomStrat.sequence;
        } else {
            const selectedStrat = stratagemData.find(s => s.id === id);
            currentSequence = selectedStrat.sequence;
        }

        currentSequence.forEach(direction => {
            let span = document.createElement('span');
            span.classList.add('arrow');
            span.innerText = unpressedArrows[direction]; 
            displayElement.appendChild(span);
        });
    }

    currentIndex = 0;
    isGameOver = false;
    
    resetBtn.className = 'reset-box'; 
    displayElement.classList.remove('start', 'success', 'error');

    if (!hasStarted) {
        resetBtn.classList.add('start');
        displayElement.classList.add('start');
        resetBtn.innerText = 'START PRACTICE';
    } else {
        resetBtn.innerText = 'RESET [R]';
    }
    
    if (!isNextInChallenge) {
        clearInterval(timerInterval);
        isTiming = false;
        timeElapsed = 0;
        score = 0;
        timeDisplay.innerText = "0.00";
        scoreDisplay.innerText = "0";
    }
}

function startTimer() {
    if (!isTiming && !isGameOver) {
        isTiming = true;
        timerInterval = setInterval(() => {
            timeElapsed += 0.01;
            timeDisplay.innerText = timeElapsed.toFixed(2);

            if ((isChallengeMode || isInfiniteMode) && timeElapsed >= 20.00) {
                timeElapsed = 20.00; 
                timeDisplay.innerText = "20.00";
                triggerGameOver(true);
            }
        }, 10);
    }
}

function triggerGameOver(didWin) {
    isGameOver = true;
    clearInterval(timerInterval);
    isTiming = false;
    
    resetBtn.className = 'reset-box'; 
    displayElement.classList.remove('start', 'success', 'error');

    const elementsToColor = isInfiniteMode ? beltElement.childNodes : displayElement.childNodes;
    
    if (didWin) {
        resetBtn.classList.add('success');
        displayElement.classList.add('success'); 
        resetBtn.innerText = 'RESET [R]';
        
        confetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#ffe900', '#6ecb89', '#ffffff']
        });

        if (!isChallengeMode && !isInfiniteMode) {
            if (!bestTimes[currentSelectedId] || timeElapsed < bestTimes[currentSelectedId]) {
                bestTimes[currentSelectedId] = timeElapsed;
                localStorage.setItem('stratagemBestTimes', JSON.stringify(bestTimes)); 
                bestTimeDisplay.innerText = timeElapsed.toFixed(2);
            }
        }

        elementsToColor.forEach(el => {
            el.classList.remove('active', 'error');
            el.classList.add('success');
        });
    } else {
        resetBtn.classList.add('error');
        displayElement.classList.add('error'); 
        resetBtn.innerText = 'RESET [R]';

        elementsToColor.forEach(el => {
            el.classList.remove('active', 'success');
            el.classList.add('error');
        });
    }
}

window.addEventListener('keydown', (event) => {
    if (!hasStarted) return;

    if (event.key.toLowerCase() === 'r') {
        loadStratagem(currentSelectedId);
        return; 
    }

    if (isGameOver) return; 
    if (!unpressedArrows[event.key]) return; 

    inputSound.currentTime = 0;
    inputSound.play().catch(err => {});

    startTimer();
    const arrowElements = isInfiniteMode ? beltElement.children : document.querySelectorAll('.arrow');

    if (isInfiniteMode) {
        if (event.key === currentSequence[currentIndex]) {
            score++;
            scoreDisplay.innerText = score;
            
            arrowElements[currentIndex].classList.add('active');
            arrowElements[currentIndex].innerText = pressedArrows[currentSequence[currentIndex]]; 
            
            currentIndex++;
            beltElement.style.transform = `translateX(${startOffset - (currentIndex * arrowStep)}px)`;
            
            let newArrow = possibleArrows[Math.floor(Math.random() * possibleArrows.length)];
            currentSequence.push(newArrow);
            
            let span = document.createElement('span');
            span.classList.add('arrow');
            span.innerText = unpressedArrows[newArrow]; 
            beltElement.appendChild(span);
            
            if (currentIndex >= 8) {
                arrowElements[currentIndex - 8].style.opacity = '0';
            }

        } else {
            arrowElements[currentIndex].classList.add('error');
            triggerGameOver(false);
        }

    } else {
        if (event.key === currentSequence[currentIndex]) {
            arrowElements[currentIndex].classList.add('active');
            arrowElements[currentIndex].innerText = pressedArrows[currentSequence[currentIndex]]; 
            
            currentIndex++;
            
            if (isChallengeMode) {
                score++;
                scoreDisplay.innerText = score;
            }

            if (currentIndex === currentSequence.length) {
                if (isChallengeMode) {
                    loadStratagem('challenge', true); 
                } else {
                    triggerGameOver(true); 
                }
            }
        } else {
            if (isChallengeMode) {
                currentIndex = 0;
                arrowElements.forEach((el, idx) => {
                    el.classList.remove('active');
                    el.classList.add('error');
                    el.innerText = unpressedArrows[currentSequence[idx]]; 
                });
                setTimeout(() => {
                    arrowElements.forEach(el => el.classList.remove('error'));
                }, 200);
            } else {
                triggerGameOver(false);
            }
        }
    }
});

resetBtn.addEventListener('click', () => {
    if (!hasStarted) {
        hasStarted = true;
    }
    loadStratagem(currentSelectedId);
});
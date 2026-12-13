document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initSpaNavigation();
    renderFavorites(); // 저장된 즐겨찾기 목록 불러오기
    initCustomTaskFilters(); // 나만의 숙제 필터 및 목록 렌더링 초기화
    initReusableAccordions(); // 공통 아코디언 초기화
    initApiKeyModal(); // API Key 설정
});

// ==========================================
//  다크모드 / 라이트모드 토글 기능
// ==========================================
function initThemeToggle() {
    const toggleButton = document.getElementById('theme-toggle');
    const htmlElement = document.documentElement;

    if (!toggleButton) return;

    const currentTheme = htmlElement.getAttribute('data-theme');
    toggleButton.textContent = currentTheme === 'dark' ? '☀️ Light' : '🌙 Dark';

    toggleButton.addEventListener('click', () => {
        const isDarkMode = htmlElement.getAttribute('data-theme') === 'dark';

        if (isDarkMode) {
            htmlElement.removeAttribute('data-theme');
            localStorage.setItem('theme', 'light');
            toggleButton.textContent = '🌙 Dark';
        } else {
            htmlElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
            toggleButton.textContent = '☀️ Light';
        }
    });
}

// ==========================================
//  SPA 네비게이션, 현재 위치(aria-current), 모바일 햄버거 메뉴
// ==========================================
function initSpaNavigation() {
    const navButtons = document.querySelectorAll('.spa-nav-btn');
    const menuToggleBtn = document.getElementById('menu-toggle-btn');
    const menuCloseBtn = document.getElementById('menu-close-btn');
    const navList = document.getElementById('nav-list');
    const navOverlay = document.getElementById('nav-overlay');

    if (navButtons.length === 0) return;

    // 메뉴 닫기
    function closeMobileMenu() {
        if (!navList || !menuToggleBtn) return;

        navList.classList.remove('open');
        document.body.classList.remove('menu-open');

        menuToggleBtn.setAttribute('aria-expanded', 'false');
        menuToggleBtn.setAttribute('aria-label', '메뉴 열기');
    }

    // 메뉴 열기
    function openMobileMenu() {
        if (!navList || !menuToggleBtn) return;

        navList.classList.add('open');
        document.body.classList.add('menu-open');

        menuToggleBtn.setAttribute('aria-expanded', 'true');
        menuToggleBtn.setAttribute('aria-label', '메뉴 닫기');
    }

    // 헤더의 메뉴 버튼
    if (menuToggleBtn) {
        menuToggleBtn.addEventListener('click', () => {
            if (navList.classList.contains('open')) {
                closeMobileMenu();
            } else {
                openMobileMenu();
            }
        });
    }

    // 사이드 메뉴 내부 X 버튼
    if (menuCloseBtn) {
        menuCloseBtn.addEventListener('click', closeMobileMenu);
    }

    // 메뉴 바깥쪽 클릭
    if (navOverlay) {
        navOverlay.addEventListener('click', closeMobileMenu);
    }

    // ESC 키
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeMobileMenu();
        }
    });

    // 메뉴 항목 선택
    navButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();

            const targetId = btn.getAttribute('data-target');
            switchSection(targetId, true);

            closeMobileMenu();
        });
    });

    // 최초 접속 화면
    const initialSection = window.location.hash
        ? window.location.hash.substring(1)
        : (localStorage.getItem('maple_active_section') || 'section-register');

    switchSection(initialSection, false);

    const activeMenu = document.querySelector(
        '.main-nav .nav-item[aria-current="page"]'
    );

    const activeSection = activeMenu
        ? activeMenu.getAttribute('data-target')
        : 'section-register';

    history.replaceState(
        { section: activeSection },
        '',
        window.location.href
    );

    // 뒤로 가기 / 앞으로 가기
    window.addEventListener('popstate', (e) => {
        const targetId = (e.state && e.state.section)
            ? e.state.section
            : (window.location.hash
                ? window.location.hash.substring(1)
                : 'section-register');

        switchSection(targetId, false);
        closeMobileMenu();
    });

    // PC 화면으로 변경하면 메뉴 닫기
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            closeMobileMenu();
        }
    });
}

function switchSection(targetId, pushHistory = false) {
    const navButtons = document.querySelectorAll('.spa-nav-btn');
    const sections = document.querySelectorAll('.spa-section');

    navButtons.forEach(b => {
        b.classList.remove('active');
        b.removeAttribute('aria-current');
    });

    const targetBtns = document.querySelectorAll(`.spa-nav-btn[data-target="${targetId}"]`);
    if (targetBtns.length === 0) targetId = 'section-register';

    document.querySelectorAll(`.spa-nav-btn[data-target="${targetId}"]`).forEach(b => {
        b.classList.add('active');
        b.setAttribute('aria-current', 'page');
    });

    sections.forEach(sec => sec.style.display = 'none');

    const targetSection = document.getElementById(targetId);
    if (targetSection) targetSection.style.display = 'block';

    if (pushHistory) {
        history.pushState({ section: targetId }, '', `#${targetId}`);
    }

    localStorage.setItem('maple_active_section', targetId);

    if (targetId === 'section-register') {
        const currentName = charName ? charName.textContent.trim() : '';
        if (currentName && currentName !== '닉네임' && charCard.style.display === 'flex') {
            renderCustomTasksForCharacter(currentName);
        }
    }
}

// ==========================================
//  닉네임 입력 유효성 검사
// ==========================================
const nicknameInput = document.getElementById('nickname');
const statusMessage = document.getElementById('status-message');
const searchBtn = document.getElementById('search-btn');

if (nicknameInput) {
    nicknameInput.addEventListener('input', (e) => {
        const val = e.target.value;

        const isolatedJamoRegex = /[ㄱ-ㅎㅏ-ㅣ]/;
        if (isolatedJamoRegex.test(val)) {
            statusMessage.textContent = '❌ 단독 자음이나 모음은 닉네임으로 사용할 수 없습니다.';
            statusMessage.style.color = '#e63946';
            return;
        }

        const specialCharRegex = /[^가-힣a-zA-Z0-9]/;
        if (specialCharRegex.test(val)) {
            statusMessage.textContent = '❌ 특수문자는 닉네임에 사용할 수 없습니다.';
            statusMessage.style.color = '#e63946';
            return;
        }

        const hasKorean = /[가-힣]/.test(val);
        const maxLength = hasKorean ? 8 : 16;

        if (val.length > maxLength) {
            e.target.value = val.slice(0, maxLength);
            statusMessage.textContent = `❌ ${hasKorean ? '한글은 최대 8자' : '영문/숫자는 최대 16자'}까지 입력할 수 있습니다.`;
            statusMessage.style.color = '#e63946';
            return;
        }

        const trimmedVal = val.trim();
        if (trimmedVal.length > 0) {
            statusMessage.textContent = `💡 '${trimmedVal}' 입력 중... 조회 버튼을 눌러주세요.`;
            statusMessage.style.color = 'var(--primary-color)';
        } else {
            statusMessage.textContent = '닉네임을 입력하고 조회 버튼을 누르세요.';
            statusMessage.style.color = 'var(--text-sub)';
        }
    });
}

// ==========================================
//  캐릭터 조회 및 API 정보 연동
// ==========================================
let cachedSchedulerData = null;
const completedFilterCheckbox = document.getElementById('completed-filter-checkbox');
const filterLabel = document.getElementById('filter-label');

if (completedFilterCheckbox) {
    completedFilterCheckbox.addEventListener('change', (e) => {
        const isChecked = e.target.checked;
        if (filterLabel) {
            filterLabel.style.color = isChecked ? "var(--primary-color)" : "var(--text-sub)";
            filterLabel.style.fontWeight = isChecked ? "bold" : "normal";
        }
        if (cachedSchedulerData) {
            renderAllTasks(cachedSchedulerData, isChecked);
        }
    });
}

const searchForm = document.getElementById('search-form');
const charCard = document.getElementById('character-card');
const charImg = document.getElementById('char-image');
const charName = document.getElementById('char-name');
const charLevel = document.getElementById('char-level');
const charClass = document.getElementById('char-class');


if (searchForm) {
    searchForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const nickname = nicknameInput.value.trim();

        if (!nickname) {
            statusMessage.textContent = '❌ 캐릭터 닉네임을 입력해주세요.';
            statusMessage.style.color = '#e63946';
            nicknameInput.focus();
            return;
        }

        // 기존 조회 데이터 초기화
        cachedSchedulerData = null;

        const dailyListContainer = document.getElementById('daily-quest-list');
        const weeklyContentsListContainer = document.getElementById('weekly-contents-list');
        const weeklyBossListContainer = document.getElementById('weekly-boss-list');

        if (dailyListContainer) dailyListContainer.innerHTML = '';
        if (weeklyContentsListContainer) weeklyContentsListContainer.innerHTML = '';
        if (weeklyBossListContainer) weeklyBossListContainer.innerHTML = '';

        searchBtn.disabled = true;
        searchBtn.textContent = '조회 중...';

        statusMessage.textContent =
            `⏳ '${nickname}' 캐릭터 정보와 스케줄러를 조회하는 중입니다...`;

        try {

            // 현재 계정 유형 확인
            const testMode = isTestAccount();
            const apiKey = testMode ? '' : getApiKey();

            // 일반 계정인데 API Key가 없는 경우
            if (!testMode && !apiKey) {

                const modal = document.getElementById('api-key-modal');

                if (modal) {
                    modal.style.display = 'flex';
                    modal.setAttribute('aria-hidden', 'false');
                }

                statusMessage.textContent =
                    'API Key를 먼저 등록해주세요.';

                statusMessage.style.color = '#e63946';

                return;
            }

            // 요청 헤더 설정
            const headers = {};

            if (testMode) {
                // 테스트 계정은 서버의 .env API Key 사용
                headers['x-test-mode'] = 'true';
            } else {
                // 일반 계정은 본인 API Key 사용
                headers['x-nxopen-api-key'] = apiKey;
            }

            // 서버 요청
            const response = await fetch(
                `https://mapletodo.onrender.com/api/character?nickname=${encodeURIComponent(nickname)}`,
                {
                    method: 'GET',
                    headers
                }
            );

            const data = await response.json();

            if (!response.ok) {

                const errorMsg =
                    typeof data.error === 'string'
                        ? data.error
                        : data.error?.message || JSON.stringify(data.error);

                statusMessage.textContent = `❌ 조회 실패: ${errorMsg}`;
                statusMessage.style.color = '#e63946';

                console.error('API 조회 실패 상세:', {
                    status: response.status,
                    data: data
                });

                charCard.style.display = 'none';
                return;
            }

            // 캐릭터 정보 표시
            const basicData = data.basic;
            const schedulerData = data.scheduler;

            if (!basicData) {
                throw new Error('캐릭터 정보를 불러오지 못했습니다.');
            }

            statusMessage.textContent =
                `🎉 '${nickname}' 캐릭터 조회 및 스케줄러 연동 완료!`;

            statusMessage.style.color = 'var(--primary-color)';

            charImg.src = basicData.character_image || '';
            charName.textContent = basicData.character_name;
            charLevel.textContent = `Lv.${basicData.character_level}`;
            charClass.textContent = basicData.character_class;

            updateFavoriteButtonState(basicData.character_name);

            if (schedulerData) {
                cachedSchedulerData = schedulerData || {};

                const onlyRegistered = completedFilterCheckbox
                    ? completedFilterCheckbox.checked
                    : true;

                renderAllTasks(cachedSchedulerData, onlyRegistered);
            }

            renderCustomTasksForCharacter(basicData.character_name);

            charCard.style.display = 'flex';

        } catch (error) {

            statusMessage.textContent =
                `🚨 서버 연결 오류: ${error.message}`;

            statusMessage.style.color = '#e63946';

            console.error('캐릭터 조회 오류:', error);

            charCard.style.display = 'none';

        } finally {

            searchBtn.disabled = false;
            searchBtn.textContent = '캐릭터 조회';

        }
    });
}



function renderAllTasks(schedulerData, onlyRegistered) {

    const emptyMessage = '인게임에 등록된 항목이 없거나 조회할 수 있는 데이터가 없습니다.';

    // 빈 데이터 안내 문구 생성
    function showEmptyMessage(container) {
        if (!container) return;

        const message = document.createElement('span');
        message.className = 'task-empty-message';
        message.textContent = emptyMessage;

        container.appendChild(message);
    }

    // ==========================================
    // 일일 숙제
    // ==========================================
    const dailyListContainer = document.getElementById('daily-quest-list');

    if (dailyListContainer) {
        dailyListContainer.innerHTML = '';

        const dailyContents = Array.isArray(schedulerData.daily_contents)
            ? schedulerData.daily_contents
            : [];

        const filteredDaily = dailyContents.filter(item =>
            !onlyRegistered || item.registration_flag === 'true'
        );

        if (filteredDaily.length === 0) {
            showEmptyMessage(dailyListContainer);
        } else {
            filteredDaily.forEach(item => {
                const chip = document.createElement('div');

                const isCompleted = item.type === 'quest'
                    ? item.quest_state === '2'
                    : item.now_count >= item.max_count && item.max_count > 0;

                chip.className = `task-chip ${isCompleted ? 'completed' : ''}`;

                let displayText = item.content_name || '이름 없음';

                if (item.content_name === '몬스터파크') {
                    displayText = `몬스터파크 (${item.now_count}/${item.max_count})`;
                }

                chip.setAttribute(
                    'aria-label',
                    `${displayText}${isCompleted ? ', 완료됨' : ', 미완료'}`
                );

                chip.innerHTML = `<span>${displayText}${isCompleted ? ' [완료]' : ' [미완료]'}</span>`;

                dailyListContainer.appendChild(chip);
            });
        }
    }

    // ==========================================
    // 주간 콘텐츠 (기존 기능 유지)
    // ==========================================
    const weeklyContentsListContainer = document.getElementById('weekly-contents-list');

    if (weeklyContentsListContainer) {
        weeklyContentsListContainer.innerHTML = '';

        const weeklyContents = Array.isArray(schedulerData.weekly_contents)
            ? schedulerData.weekly_contents
            : [];

        weeklyContents.forEach(content => {
            if (onlyRegistered && content.registration_flag !== 'true') return;

            const chip = document.createElement('div');
            const isCompleted = content.now_count > 0;

            let displayText = content.content_name || '이름 없음';

            if (
                content.content_name &&
                !content.content_name.includes('에픽 던전') &&
                content.max_count > 0
            ) {
                displayText = `${content.content_name} (${content.now_count}/${content.max_count})`;
            }

            chip.className = `task-chip ${isCompleted ? 'completed' : ''}`;
            chip.setAttribute(
                'aria-label',
                `${displayText}${isCompleted ? ', 완료됨' : ', 미완료'}`
            );

            chip.innerHTML = `<span>${displayText}${isCompleted ? ' [완료]' : ' [미완료]'}</span>`;

            weeklyContentsListContainer.appendChild(chip);
        });
    }

    // ==========================================
    // 주간 보스
    // ==========================================

    const weeklyBossListContainer = document.getElementById('weekly-boss-list');
    const weeklyBossTitle = document.getElementById('weekly-boss-title');

    if (weeklyBossListContainer && schedulerData.boss_contents) {
        if (weeklyBossTitle && schedulerData.weekly_boss_clear_count !== undefined) {
            weeklyBossTitle.textContent =
                `주간 보스 (${schedulerData.weekly_boss_clear_count}/${schedulerData.weekly_boss_clear_limit_count})`;
        }

        weeklyBossListContainer.innerHTML = '';

        const weeklyBosses = schedulerData.boss_contents.filter(
            boss => boss.cycle === 'bossWeekly'
        );

        // 같은 이름의 보스끼리 그룹화
        const bossGroups = {};

        weeklyBosses.forEach(boss => {
            if (!bossGroups[boss.content_name]) {
                bossGroups[boss.content_name] = [];
            }
            bossGroups[boss.content_name].push(boss);
        });

        // 등록된 난이도와 실제 완료 난이도 비교
        weeklyBosses.forEach(boss => {
            if (onlyRegistered && boss.registration_flag !== 'true') return;

            const sameBoss = bossGroups[boss.content_name];

            const isRegistered = boss.registration_flag === 'true';
            const isCompleted = boss.complete_flag === 'true';

            // 등록된 난이도와 다른 난이도로 완료했는지 확인
            const completedOtherDifficulty = isRegistered &&
                !isCompleted &&
                sameBoss.some(other =>
                    other.difficulty !== boss.difficulty &&
                    other.complete_flag === 'true'
                );

            const chip = document.createElement('div');

            if (completedOtherDifficulty) {
                chip.className = 'task-chip boss-chip difficulty-mismatch';
                chip.setAttribute(
                    'data-tooltip',
                    '다른 난이도의 보스를 클리어하였습니다.'
                );
                chip.setAttribute(
                    'aria-label',
                    `${boss.content_name}, 등록 난이도와 다른 난이도로 완료됨`
                );
            } else {
                chip.className = `task-chip boss-chip ${isCompleted ? 'completed' : ''}`;
                chip.setAttribute(
                    'aria-label',
                    `${boss.content_name}${isCompleted ? ', 완료됨' : ', 미완료'}`
                );
            }

            let badgeClass = 'normal';

            if (boss.difficulty === 'easy') badgeClass = 'easy';
            else if (boss.difficulty === 'normal') badgeClass = 'normal';
            else if (boss.difficulty === 'hard') badgeClass = 'hard';
            else if (boss.difficulty === 'chaos') badgeClass = 'chaos';
            else if (boss.difficulty === 'extreme') badgeClass = 'extreme';

            const badgeText = boss.difficulty.charAt(0).toUpperCase();

            chip.innerHTML = `
            <span class="badge ${badgeClass}">${badgeText}</span>
            <span>${boss.content_name}</span>
        `;

            weeklyBossListContainer.appendChild(chip);
        });
    }

}


// ==========================================
//  즐겨찾기 시스템 (localStorage)
// ==========================================
const favoriteCheckbox = document.getElementById('favorite-checkbox');
const favoriteListContainer = document.getElementById('favorite-list');

function getFavorites() {
    const favorites = localStorage.getItem('maple_favorites');
    return favorites ? JSON.parse(favorites) : [];
}

if (favoriteCheckbox) {
    favoriteCheckbox.addEventListener('change', () => {
        const currentNickname = charName.textContent.trim();
        if (!currentNickname || currentNickname === '닉네임') return;
        let favorites = getFavorites();
        const index = favorites.indexOf(currentNickname);
        if (index > -1) {
            favorites.splice(index, 1);
            favoriteCheckbox.checked = false;
        } else {
            favorites.push(currentNickname);
            favoriteCheckbox.checked = true;
        }
        localStorage.setItem('maple_favorites', JSON.stringify(favorites));
        renderFavorites();
        renderCustomTasksForCharacter(currentNickname);
    });
}

function renderFavorites() {
    if (!favoriteListContainer) return;
    favoriteListContainer.innerHTML = '';
    const favorites = getFavorites();
    if (favorites.length === 0) {
        const emptySpan = document.createElement('span');
        emptySpan.className = 'favorite-empty-text';
        emptySpan.textContent = '등록된 즐겨찾기가 없습니다.';
        favoriteListContainer.appendChild(emptySpan);
        return;
    }
    favorites.forEach(nickname => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'favorite-chip';
        button.setAttribute('aria-label', `${nickname} 캐릭터 조회`);
        button.innerHTML = `<span aria-hidden="true">👤</span> <span>${nickname}</span>`;
        button.addEventListener('click', () => {
            nicknameInput.value = nickname;
            searchForm.requestSubmit();
        });
        favoriteListContainer.appendChild(button);
    });
}

function updateFavoriteButtonState(nickname) {
    if (!favoriteCheckbox) return;
    const favorites = getFavorites();
    favoriteCheckbox.checked = favorites.includes(nickname);
}

// ==========================================
//  나만의 숙제
// ==========================================
const customTaskForm = document.getElementById('custom-task-form');
const taskNameInput = document.getElementById('task-name');
const nameLenSpan = document.getElementById('name-len');
const nameError = document.getElementById('name-error');

const taskCategorySelect = document.getElementById('task-category');
const conditionalBossBox = document.getElementById('conditional-boss-box');
const bossDifficultySelect = document.getElementById('boss-difficulty');
const bossError = document.getElementById('boss-error');

const taskSubmitBtn = document.getElementById('task-submit-btn');
const formFeedbackMsg = document.getElementById('form-feedback-msg');
const customTaskListContainer = document.getElementById('custom-task-list');
const customTaskCount = document.getElementById('custom-task-count');
const customTaskEmptyMsg = document.getElementById('custom-task-empty-msg');

let currentCustomFilter = 'all'; // 기본 필터: 'all'

function initCustomTaskFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true'); // aria-pressed 반영

            currentCustomFilter = btn.getAttribute('data-filter');
            renderCustomTasks();
        });
    });
    renderCustomTasks();
}

if (taskCategorySelect) {
    taskCategorySelect.addEventListener('change', (e) => {
        const selectedVal = e.target.value;
        if (selectedVal === 'boss') {
            conditionalBossBox.style.display = 'block';
            bossDifficultySelect.disabled = false;
        } else {
            conditionalBossBox.style.display = 'none';
            bossDifficultySelect.disabled = true;
            bossDifficultySelect.value = '';
            bossError.textContent = '';
        }
    });
}

if (taskNameInput) {
    taskNameInput.addEventListener('input', (e) => {
        const val = e.target.value;
        nameLenSpan.textContent = val.length;
        const specialCharRegex = /[^가-힣a-zA-Z0-9\s]/;
        if (specialCharRegex.test(val)) {
            nameError.textContent = '❌ 특수문자는 사용할 수 없습니다.';
            taskNameInput.style.borderColor = '#e63946';
        } else if (val.trim().length > 0 && val.trim().length < 2) {
            nameError.textContent = '⚠️ 숙제 이름은 최소 2글자 이상 입력해주세요.';
            taskNameInput.style.borderColor = '#ffa53b';
        } else {
            nameError.textContent = '';
            taskNameInput.style.borderColor = val.length > 0 ? '#38d9a9' : 'var(--border-color)';
        }
    });
}

if (customTaskForm) {
    customTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const taskName = taskNameInput.value.trim();
        const category = taskCategorySelect.value;
        const bossDiff = bossDifficultySelect.value;

        const specialCharRegex = /[^가-힣a-zA-Z0-9\s]/;
        if (taskName.length < 2 || specialCharRegex.test(taskName)) {
            formFeedbackMsg.style.color = '#e63946';
            formFeedbackMsg.textContent = '❌ 입력 조건을 충족하지 못한 항목이 있습니다.';
            taskNameInput.focus();
            return;
        }

        if (category === 'boss' && !bossDiff) {
            bossError.textContent = '❌ 주간 보스 난이도를 반드시 선택해주세요.';
            bossDifficultySelect.style.borderColor = '#e63946';
            formFeedbackMsg.style.color = '#e63946';
            formFeedbackMsg.textContent = '❌ 필수 입력 조건을 확인해주세요.';
            return;
        } else {
            bossError.textContent = '';
            bossDifficultySelect.style.borderColor = 'var(--border-color)';
        }

        taskSubmitBtn.disabled = true;
        taskSubmitBtn.textContent = '등록 중...';
        formFeedbackMsg.style.color = 'var(--primary-color)';
        formFeedbackMsg.textContent = '⏳ 데이터를 저장하는 중입니다...';

        setTimeout(() => {
            try {
                const taskAlarmCheckbox = document.getElementById('task-alarm');
                const newTask = {
                    name: taskName,
                    category: category,
                    difficulty: bossDiff || null,
                    alarm: taskAlarmCheckbox ? taskAlarmCheckbox.checked : false,
                    date: new Date().toLocaleDateString()
                };

                const savedCustomTasks = JSON.parse(localStorage.getItem('maple_custom_tasks') || '[]');
                savedCustomTasks.push(newTask);
                localStorage.setItem('maple_custom_tasks', JSON.stringify(savedCustomTasks));

                renderCustomTasks();

                formFeedbackMsg.style.color = '#0ca678';
                formFeedbackMsg.textContent = `🎉 성공적으로 '${taskName}' 숙제가 등록되었습니다!`;

                customTaskForm.reset();
                if (conditionalBossBox) conditionalBossBox.style.display = 'none';
                nameLenSpan.textContent = '0';
                taskNameInput.style.borderColor = 'var(--border-color)';
            } catch (err) {
                formFeedbackMsg.style.color = '#e63946';
                formFeedbackMsg.textContent = '🚨 저장 중 오류가 발생했습니다.';
            } finally {
                taskSubmitBtn.disabled = false;
                taskSubmitBtn.textContent = '숙제 등록하기';
            }
        }, 400);
    });
}

function renderCustomTasks() {
    if (!customTaskListContainer) return;
    customTaskListContainer.innerHTML = '';

    const savedTasks = JSON.parse(localStorage.getItem('maple_custom_tasks') || '[]');
    const totalCount = savedTasks.length;

    // 3가지 필터링 조건 적용 (all, general, boss)
    const filteredTasks = savedTasks.filter(task => {
        if (currentCustomFilter === 'general') {
            return task.category === 'daily' || task.category === 'weekly';
        } else if (currentCustomFilter === 'boss') {
            return task.category === 'boss';
        }
        return true; // 'all'
    });

    if (customTaskCount) {
        customTaskCount.textContent = `(총 ${filteredTasks.length}개)`;
    }

    // 빈 화면 분기 안내 (전체 목록이 없는 경우 vs 선택한 조건에 맞는 결과만 없는 경우)
    if (totalCount === 0) {
        customTaskEmptyMsg.style.display = 'block';
        customTaskEmptyMsg.textContent = '📭 등록된 나만의 숙제가 없습니다. 위 폼을 통해 새로운 숙제를 등록해 보세요!';
        return;
    }

    if (filteredTasks.length === 0) {
        customTaskEmptyMsg.style.display = 'block';
        customTaskEmptyMsg.textContent = '🔍 선택한 조건에 맞는 숙제가 없습니다. 다른 필터를 선택하거나 새로운 숙제를 추가해 보세요.';
        return;
    }

    customTaskEmptyMsg.style.display = 'none';

    filteredTasks.forEach((task) => {
        const index = savedTasks.indexOf(task);
        const chip = document.createElement('div');
        chip.className = 'task-chip';

        let badgeHtml = '';
        if (task.category === 'boss' && task.difficulty) {
            let badgeClass = 'normal';
            if (task.difficulty === 'easy') badgeClass = 'easy';
            else if (task.difficulty === 'normal') badgeClass = 'normal';
            else if (task.difficulty === 'hard') badgeClass = 'hard';
            else if (task.difficulty === 'chaos') badgeClass = 'chaos';
            else if (task.difficulty === 'extreme') badgeClass = 'extreme';

            const badgeText = task.difficulty.charAt(0).toUpperCase();
            badgeHtml = `<span class="badge ${badgeClass}">${badgeText}</span>`;
        }

        const categoryLabel = task.category === 'daily' ? '일일' : task.category === 'weekly' ? '주간' : '보스';

        chip.innerHTML = `
            ${badgeHtml}
            <span>[${categoryLabel}] ${task.name}</span>
            <button type="button" class="delete-task-btn" data-index="${index}" style="background:none; border:none; color:#e63946; cursor:pointer; margin-left:6px; font-weight:bold;" aria-label="삭제">×</button>
        `;

        const deleteBtn = chip.querySelector('.delete-task-btn');
        deleteBtn.setAttribute('aria-label', `${task.name} 숙제 삭제`);
        deleteBtn.addEventListener('click', () => {
            savedTasks.splice(index, 1);
            localStorage.setItem('maple_custom_tasks', JSON.stringify(savedTasks));
            renderCustomTasks();
        });

        customTaskListContainer.appendChild(chip);
    });
}

function renderCustomTasksForCharacter(characterName) {
    const container = document.getElementById('char-custom-task-list');
    const customTaskGroupWrapper = container ? container.closest('.task-group') : null;
    if (!container || !customTaskGroupWrapper) return;

    const favorites = getFavorites();
    const isFavorite = favorites.includes(characterName);

    if (!isFavorite) {
        customTaskGroupWrapper.style.display = 'none';
        return;
    }

    customTaskGroupWrapper.style.display = 'block';
    container.innerHTML = '';

    const savedTasks = JSON.parse(localStorage.getItem('maple_custom_tasks') || '[]');
    const completionMap = JSON.parse(localStorage.getItem(`maple_task_status_${characterName}`) || '{}');

    if (savedTasks.length === 0) {
        container.innerHTML = `<span class="favorite-empty-text">등록된 커스텀 숙제가 없습니다. '나만의 숙제 관리' 탭에서 추가해 보세요!</span>`;
        return;
    }

    savedTasks.forEach((task, index) => {
        const chip = document.createElement('div');
        const isCompleted = completionMap[index] || false;

        chip.className = `task-chip ${isCompleted ? 'completed' : ''}`;
        chip.style.cursor = 'pointer';

        let badgeHtml = '';
        if (task.category === 'boss' && task.difficulty) {
            let badgeClass = 'normal';
            if (task.difficulty === 'easy') badgeClass = 'easy';
            else if (task.difficulty === 'normal') badgeClass = 'normal';
            else if (task.difficulty === 'hard') badgeClass = 'hard';
            else if (task.difficulty === 'chaos') badgeClass = 'chaos';
            else if (task.difficulty === 'extreme') badgeClass = 'extreme';

            const badgeText = task.difficulty.charAt(0).toUpperCase();
            badgeHtml = `<span class="badge ${badgeClass}">${badgeText}</span>`;
        }

        const categoryLabel = task.category === 'daily' ? '일일' : task.category === 'weekly' ? '주간' : '보스';

        chip.innerHTML = `
            ${badgeHtml}
            <span>[${categoryLabel}] ${task.name}</span>
            <span style="font-size: 0.75rem; margin-left: 4px; color: ${isCompleted ? '#0ca678' : 'var(--text-sub)'};">
                ${isCompleted ? '✓ 완료' : '미완료'}
            </span>
        `;

        chip.setAttribute('role', 'button');
        chip.setAttribute('tabindex', '0');
        chip.setAttribute('aria-pressed', String(isCompleted));
        chip.setAttribute('aria-label', `[${categoryLabel}] ${task.name}, ${isCompleted ? '완료됨' : '미완료'}`);

        chip.addEventListener('click', () => {
            const currentStatus = completionMap[index] || false;
            completionMap[index] = !currentStatus;
            localStorage.setItem(`maple_task_status_${characterName}`, JSON.stringify(completionMap));
            renderCustomTasksForCharacter(characterName);
        });
        chip.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                chip.click();
            }
        });

        container.appendChild(chip);
    });
}

// ==========================================
//  접속 시 숙제 알림 모달
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    checkAndShowAlarmModal();
});

function checkAndShowAlarmModal() {
    const modal = document.getElementById('custom-alarm-modal');
    if (!modal) return;

    const hideUntil = localStorage.getItem('maple_alarm_hide_until');
    if (hideUntil) {
        const nowTime = new Date().getTime();
        if (nowTime < parseInt(hideUntil, 10)) {
            return;
        } else {
            localStorage.removeItem('maple_alarm_hide_until');
        }
    }

    const savedTasks = JSON.parse(localStorage.getItem('maple_custom_tasks') || '[]');
    const alarmTasks = savedTasks.filter(task => task.alarm === true);

    if (alarmTasks.length === 0) return;

    const modalTaskList = document.getElementById('modal-task-list');
    modalTaskList.innerHTML = '';
    alarmTasks.forEach(task => {
        const item = document.createElement('div');
        item.className = 'modal-task-item';
        const categoryLabel = task.category === 'daily' ? '일일' : task.category === 'weekly' ? '주간' : '보스';
        item.textContent = `📌 [${categoryLabel}] ${task.name}`;
        modalTaskList.appendChild(item);
    });

    modal.style.display = 'flex';
    modal.removeAttribute('aria-hidden');

    const closeBtn = document.getElementById('modal-close-btn');
    const confirmBtn = document.getElementById('modal-confirm-btn');
    const hideTodayCheckbox = document.getElementById('alarm-hide-option');
    const hideWeekCheckbox = document.getElementById('alarm-hide-option-week');

    if (hideTodayCheckbox && hideWeekCheckbox) {
        hideTodayCheckbox.addEventListener('change', () => {
            if (hideTodayCheckbox.checked) hideWeekCheckbox.checked = false;
        });
        hideWeekCheckbox.addEventListener('change', () => {
            if (hideWeekCheckbox.checked) hideTodayCheckbox.checked = false;
        });
    }

    const previousFocus = document.activeElement;
    if (confirmBtn) confirmBtn.focus();

    const closeModalHandler = () => {
        const now = new Date().getTime();
        if (hideTodayCheckbox && hideTodayCheckbox.checked) {
            const expireTime = now + (24 * 60 * 60 * 1000);
            localStorage.setItem('maple_alarm_hide_until', expireTime);
        } else if (hideWeekCheckbox && hideWeekCheckbox.checked) {
            const expireTime = now + (7 * 24 * 60 * 60 * 1000);
            localStorage.setItem('maple_alarm_hide_until', expireTime);
        }
        modal.style.display = 'none';
        modal.setAttribute('aria-hidden', 'true');
        if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
        document.removeEventListener('keydown', handleModalKeydown);
    };

    const handleModalKeydown = (event) => {
        if (event.key === 'Escape') closeModalHandler();
        if (event.key === 'Tab') {
            const focusable = [...modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
    };
    document.addEventListener('keydown', handleModalKeydown);

    if (closeBtn) closeBtn.onclick = closeModalHandler;
    if (confirmBtn) confirmBtn.onclick = closeModalHandler;
}

// 재사용 가능한 아코디언 초기화 (페이지 내 여러 영역에 공통 적용)
function initReusableAccordions(root = document) {
    const triggers = root.querySelectorAll('[data-accordion-trigger]');
    triggers.forEach((trigger) => {
        if (trigger.dataset.accordionBound === 'true') return;
        trigger.dataset.accordionBound = 'true';

        const panelId = trigger.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        if (!panel) return;

        trigger.addEventListener('click', () => {
            const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
            const nextExpanded = !isExpanded;

            trigger.setAttribute('aria-expanded', String(nextExpanded));
            panel.hidden = !nextExpanded;

            const statusEl = trigger.querySelector('.accordion-status-text');
            if (statusEl) {
                statusEl.textContent = nextExpanded ? '접기' : '펼치기';
            }
        });
    });
}


// ==========================================
// API Key 저장 및 관리
// ==========================================

const API_KEY_STORAGE = 'maple_nexon_api_key';
const TEST_MODE_STORAGE = 'maple_test_account';

// 저장된 API Key 가져오기
function getApiKey() {
    return localStorage.getItem(API_KEY_STORAGE) || '';
}

// 테스트 계정 여부 확인
function isTestAccount() {
    return localStorage.getItem(TEST_MODE_STORAGE) === 'true';
}

// API Key 모달 초기화
function initApiKeyModal() {

    const modal = document.getElementById('api-key-modal');
    const openBtn = document.getElementById('api-key-open-btn');
    const closeBtn = document.getElementById('api-modal-close');

    const keyInput = document.getElementById('api-key-input');
    const recentBtn = document.getElementById('api-key-recent-btn');
    const saveBtn = document.getElementById('api-key-save-btn');
    const testLoginBtn = document.getElementById('api-test-login-btn');

    const status = document.getElementById('api-key-status');

    // 필수 요소 확인
    if (
        !modal ||
        !openBtn ||
        !closeBtn ||
        !keyInput ||
        !recentBtn ||
        !saveBtn ||
        !testLoginBtn ||
        !status
    ) {
        console.error('API Key 설정 요소를 찾을 수 없습니다.');
        return;
    }

    // ==========================================
    // 모달 열기
    // ==========================================

    function openModal() {

        modal.style.display = 'flex';
        modal.setAttribute('aria-hidden', 'false');

        keyInput.value = '';
        status.textContent = '';

        setTimeout(() => keyInput.focus(), 100);
    }

    // ==========================================
    // 모달 닫기
    // ==========================================

    function closeModal() {

        modal.style.display = 'none';
        modal.setAttribute('aria-hidden', 'true');
    }

    // API Key 발급 방법 자세히 보기
    const guideLink = document.getElementById('api-guide-link');

    if (guideLink) {
        guideLink.addEventListener('click', (event) => {
            event.preventDefault();

            // API Key 모달 닫기
            closeModal();

            // 이용방법 섹션으로 이동
            switchSection('section-guide', true);

            // 페이지 상단으로 이동
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    openBtn.addEventListener('click', openModal);

    closeBtn.addEventListener('click', closeModal);

    // 배경 클릭
    modal.addEventListener('click', (event) => {

        if (event.target === modal) {
            closeModal();
        }

    });

    // ESC 키
    document.addEventListener('keydown', (event) => {

        if (
            event.key === 'Escape' &&
            modal.style.display === 'flex'
        ) {
            closeModal();
        }

    });

    // ==========================================
    // 최근 입력한 API Key 사용
    // ==========================================

    recentBtn.addEventListener('click', () => {

        const savedKey = getApiKey();

        if (!savedKey) {

            status.textContent = '저장된 API Key가 없습니다.';
            status.style.color = '#e63946';

            return;
        }

        keyInput.value = savedKey;

        status.textContent = '저장된 API Key를 불러왔습니다.';
        status.style.color = '#16a34a';

    });

    // ==========================================
    // 일반 사용자 API Key 저장
    // ==========================================

    saveBtn.addEventListener('click', () => {

        const apiKey = keyInput.value.trim();

        if (!apiKey) {

            status.textContent = 'API Key를 입력해주세요.';
            status.style.color = '#e63946';

            keyInput.focus();

            return;
        }

        try {

            localStorage.setItem(API_KEY_STORAGE, apiKey);

            // 테스트 계정에서 일반 계정으로 전환
            localStorage.removeItem(TEST_MODE_STORAGE);

            openBtn.textContent = '🔑 API Key 설정 완료';

            status.textContent = 'API Key가 저장되었습니다.';
            status.style.color = '#16a34a';

            setTimeout(closeModal, 700);

        } catch (error) {

            status.textContent = '브라우저 저장에 실패했습니다.';
            status.style.color = '#e63946';

            console.error(error);

        }

    });

    // ==========================================
    // 테스트 계정 로그인
    // ==========================================

    testLoginBtn.addEventListener('click', () => {

        try {

            // 테스트 계정 모드 저장
            localStorage.setItem(TEST_MODE_STORAGE, 'true');

            status.textContent = '테스트 계정으로 로그인되었습니다.';
            status.style.color = '#16a34a';

            openBtn.textContent = '🎓 테스트 계정';

            setTimeout(closeModal, 700);

        } catch (error) {

            status.textContent = '계정 설정 저장에 실패했습니다.';
            status.style.color = '#e63946';

            console.error(error);

        }

    });

    // ==========================================
    // 새로고침 후 계정 상태 복원
    // ==========================================

    if (isTestAccount()) {

        openBtn.textContent = '🎓 테스트 계정';

    } else if (getApiKey()) {

        openBtn.textContent = '🔑 API Key 설정 완료';

    } else {

        openBtn.textContent = '🔑 API Key';

    }

}


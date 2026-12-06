
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

app.use(cors());

const PORT = process.env.PORT || 3000;

// ==========================================
// 메이플스토리 캐릭터 조회 API
// ==========================================

app.get('/api/character', async (req, res) => {

    const nickname = req.query.nickname;

    // 닉네임 확인
    if (!nickname || !nickname.trim()) {
        return res.status(400).json({
            error: '캐릭터 닉네임을 입력해주세요.'
        });
    }

    // ==========================================
    // API Key 선택
    // ==========================================

    const testMode = req.get('x-test-mode') === 'true';

    let apiKey;

    if (testMode) {

        // 테스트 계정: 서버 환경변수 사용
        apiKey = process.env.API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                error: '테스트 계정 API Key가 서버에 설정되지 않았습니다.'
            });
        }

    } else {

        // 일반 계정: 사용자 API Key 사용
        apiKey = req.get('x-nxopen-api-key');

        if (!apiKey) {
            return res.status(401).json({
                error: 'API Key를 등록해주세요.'
            });
        }

    }

    try {

        // 넥슨 API 공통 헤더
        const headers = {
            'x-nxopen-api-key': apiKey
        };

        // ==========================================
        // 1. 캐릭터 OCID 조회
        // ==========================================

        const idRes = await fetch(
            `https://open.api.nexon.com/maplestory/v1/id?character_name=${encodeURIComponent(nickname)}`,
            { headers }
        );

        const idData = await idRes.json();

        if (!idRes.ok) {

            return res.status(idRes.status).json({
                error: idData.error?.message ||
                    idData.error ||
                    '캐릭터 조회에 실패했습니다.'
            });

        }

        if (!idData.ocid) {

            return res.status(404).json({
                error: '캐릭터 정보를 찾을 수 없습니다.'
            });

        }

        const ocid = idData.ocid;

        // ==========================================
        // 2. 캐릭터 기본 정보 및 스케줄러 조회
        // ==========================================

        const [basicRes, schedulerRes] = await Promise.all([

            fetch(
                `https://open.api.nexon.com/maplestory/v1/character/basic?ocid=${encodeURIComponent(ocid)}`,
                { headers }
            ),

            fetch(
                `https://open.api.nexon.com/maplestory/v1/scheduler/character-state?ocid=${encodeURIComponent(ocid)}`,
                { headers }
            )

        ]);

        const basicData = await basicRes.json();

        if (!basicRes.ok) {

            return res.status(basicRes.status).json({
                error: '캐릭터 기본 정보를 가져오지 못했습니다.'
            });

        }

        const schedulerData = schedulerRes.ok
            ? await schedulerRes.json()
            : null;

        // ==========================================
        // 3. 결과 반환
        // ==========================================

        return res.json({

            ocid,

            basic: basicData,

            scheduler: schedulerData

        });

    } catch (error) {

        // API Key는 로그에 기록하지 않음
        console.error('캐릭터 조회 오류:', error.message);

        return res.status(500).json({
            error: '서버 내부 오류가 발생했습니다.'
        });

    }

});

// ==========================================
// 서버 실행
// ==========================================

app.listen(PORT, () => {

    console.log(`서버 실행 중: ${PORT}`);

});

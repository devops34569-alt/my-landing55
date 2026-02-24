// ===================================
// Database Management Utility
// ===================================

/**
 * YOUNIBUS 데이터베이스 관리 유틸리티
 * - RESTful API와 로컬 JSON 파일 모두 지원
 * - 자동 fallback 기능
 */

class DatabaseManager {
    constructor() {
        // API 우선, 실패 시 자동으로 로컬 파일 사용
        this.useLocalFiles = false;
        this.dataPath = 'data/';
        this.apiAvailable = null; // API 상태 캐시
    }

    /**
     * 데이터 조회
     * @param {string} tableName - 테이블 이름 (inquiries, reviews, references)
     * @param {object} options - 조회 옵션 { limit, sort, filter }
     */
    async getData(tableName, options = {}) {
        // 강제 로컬 모드
        if (this.useLocalFiles) {
            console.log(`[DB] 로컬 파일 모드: ${tableName}`);
            return await this.getDataFromFile(tableName, options);
        }
        
        // API 시도, 실패 시 자동으로 로컬 파일
        try {
            console.log(`[DB] API 시도: ${tableName}`);
            const data = await this.getDataFromAPI(tableName, options);
            console.log(`[DB] API 성공: ${tableName}, ${data.length}개 항목`);
            return data;
        } catch (error) {
            console.warn(`[DB] API 실패 (${error.message}), 로컬 파일로 전환: ${tableName}`);
            return await this.getDataFromFile(tableName, options);
        }
    }

    /**
     * API에서 데이터 조회
     */
    async getDataFromAPI(tableName, options = {}) {
        const { limit = 100, sort = '-created_date' } = options;
        const url = `tables/${tableName}?limit=${limit}&sort=${sort}`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`API 오류: ${response.status}`);
        }
        
        const result = await response.json();
        return result.data || [];
    }

    /**
     * 로컬 JSON 파일에서 데이터 조회
     */
    async getDataFromFile(tableName, options = {}) {
        try {
            const filePath = `${this.dataPath}${tableName}.json`;
            console.log(`[DB] 로컬 파일 로드 시도: ${filePath}`);
            
            const response = await fetch(filePath);
            if (!response.ok) {
                throw new Error(`파일 로드 실패: ${response.status}`);
            }
            
            const json = await response.json();
            let data = json.data || [];
            console.log(`[DB] 로컬 파일 로드 성공: ${tableName}, ${data.length}개 항목`);

            // 정렬 처리
            if (options.sort) {
                data = this.sortData(data, options.sort);
            }

            // 필터 처리
            if (options.filter) {
                data = data.filter(options.filter);
            }

            // 제한 처리
            if (options.limit) {
                data = data.slice(0, options.limit);
            }

            return data;
        } catch (error) {
            console.error(`[DB] 로컬 파일 로드 오류 (${tableName}):`, error);
            return [];
        }
    }

    /**
     * 데이터 추가
     * @param {string} tableName - 테이블 이름
     * @param {object} data - 추가할 데이터
     */
    async addData(tableName, data) {
        if (this.useLocalFiles) {
            console.warn('[DB] 로컬 파일 모드: 데이터 추가는 시뮬레이션됩니다 (실제 파일에 저장되지 않음)');
            // 로컬 모드에서는 성공한 것처럼 시뮬레이션
            return {
                ...data,
                id: 'local-' + Date.now(),
                created_date: new Date().toISOString()
            };
        }

        try {
            console.log(`[DB] API 데이터 추가: ${tableName}`);
            const response = await fetch(`tables/${tableName}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`데이터 추가 실패: ${response.status}`);
            }

            const result = await response.json();
            console.log(`[DB] API 데이터 추가 성공: ${tableName}`);
            return result;
        } catch (error) {
            console.error('[DB] 데이터 추가 오류:', error);
            // API 실패 시에도 로컬 시뮬레이션
            console.warn('[DB] API 실패, 로컬 시뮬레이션으로 대체');
            return {
                ...data,
                id: 'local-' + Date.now(),
                created_date: new Date().toISOString()
            };
        }
    }

    /**
     * 데이터 업데이트
     * @param {string} tableName - 테이블 이름
     * @param {string} id - 레코드 ID
     * @param {object} data - 업데이트할 데이터
     */
    async updateData(tableName, id, data) {
        if (this.useLocalFiles) {
            console.warn('로컬 파일 모드에서는 데이터 업데이트가 지원되지 않습니다.');
            return null;
        }

        try {
            const response = await fetch(`tables/${tableName}/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`데이터 업데이트 실패: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('데이터 업데이트 오류:', error);
            throw error;
        }
    }

    /**
     * 데이터 삭제
     * @param {string} tableName - 테이블 이름
     * @param {string} id - 레코드 ID
     */
    async deleteData(tableName, id) {
        if (this.useLocalFiles) {
            console.warn('로컬 파일 모드에서는 데이터 삭제가 지원되지 않습니다.');
            return false;
        }

        try {
            const response = await fetch(`tables/${tableName}/${id}`, {
                method: 'DELETE'
            });

            return response.ok;
        } catch (error) {
            console.error('데이터 삭제 오류:', error);
            throw error;
        }
    }

    /**
     * 데이터 정렬
     */
    sortData(data, sortField) {
        const descending = sortField.startsWith('-');
        const field = descending ? sortField.substring(1) : sortField;

        return [...data].sort((a, b) => {
            let aVal = a[field];
            let bVal = b[field];

            // 날짜 처리
            if (field.includes('date') || field.includes('Date')) {
                aVal = new Date(aVal).getTime();
                bVal = new Date(bVal).getTime();
            }

            if (aVal < bVal) return descending ? 1 : -1;
            if (aVal > bVal) return descending ? -1 : 1;
            return 0;
        });
    }

    /**
     * 로컬 파일 모드로 전환
     */
    enableLocalMode() {
        this.useLocalFiles = true;
        console.log('로컬 파일 모드 활성화');
    }

    /**
     * API 모드로 전환
     */
    enableAPIMode() {
        this.useLocalFiles = false;
        console.log('API 모드 활성화');
    }
}

// 전역 인스턴스 생성
const db = new DatabaseManager();

// 브라우저 환경에서 전역으로 사용 가능하도록
if (typeof window !== 'undefined') {
    window.db = db;
}

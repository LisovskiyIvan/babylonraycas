import init, * as wasmExports from './pkg/raycasts.js';

export interface HitResult {
    hit: boolean;
    distance: number;
    point: { x: number; y: number; z: number };
    normal: { x: number; y: number; z: number };
}

export interface BatchHitResult {
    hits: HitResult[];
}

export class RayCasterService {
    private raycaster: wasmExports.RayCaster | null = null;
    private initialized = false;

    async initialize(): Promise<void> {
        if (this.initialized) return;

        try {
            // Инициализация WASM модуля
            console.log('🔄 Инициализация WASM модуля...');
            await init();
            console.log('🔄 WASM модуль загружен, настраиваем panic hook...');
            wasmExports.init_panic_hook();
            this.initialized = true;
            console.log('✅ RayCaster WASM модуль успешно инициализирован');
        } catch (error) {
            console.error('❌ Ошибка инициализации RayCaster:', error);
            throw error;
        }
    }

    /**
     * Создает RayCaster из Babylon.js меша
     */
    createFromBabylonMesh(mesh: BABYLON.Mesh): void {
        if (!this.initialized) {
            throw new Error('RayCaster не инициализирован. Вызовите initialize() сначала.');
        }

        // Получаем геометрию меша
        const positions = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
        const indices = mesh.getIndices();

        if (!positions || !indices) {
            throw new Error('Меш не содержит данные о позициях или индексах');
        }

        // Конвертируем в Float32Array и Uint32Array
        const vertices = new Float32Array(positions);
        const indexArray = new Uint32Array(indices);

        // Освобождаем предыдущий raycaster если есть
        if (this.raycaster) {
            this.raycaster.free();
        }

        // Создаем новый raycaster
        this.raycaster = new wasmExports.RayCaster(vertices, indexArray);
        
        console.log(`✅ RayCaster создан для меша "${mesh.name}" с ${vertices.length / 3} вершинами и ${indices.length / 3} треугольниками`);
    }

    /**
     * Создает RayCaster из массива мешей
     */
    createFromBabylonMeshes(meshes: BABYLON.Mesh[]): void {
        if (!this.initialized) {
            throw new Error('RayCaster не инициализирован. Вызовите initialize() сначала.');
        }

        const allVertices: number[] = [];
        const allIndices: number[] = [];
        let vertexOffset = 0;

        for (const mesh of meshes) {
            const positions = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
            const indices = mesh.getIndices();

            if (positions && indices) {
                // Принудительно обновляем матрицы трансформации
                mesh.computeWorldMatrix(true);
                
                // Применяем трансформации меша к вершинам
                const worldMatrix = mesh.getWorldMatrix();
                const transformedPositions: number[] = [];
                
                for (let i = 0; i < positions.length; i += 3) {
                    const vertex = new BABYLON.Vector3(positions[i], positions[i + 1], positions[i + 2]);
                    const transformedVertex = BABYLON.Vector3.TransformCoordinates(vertex, worldMatrix);
                    transformedPositions.push(transformedVertex.x, transformedVertex.y, transformedVertex.z);
                }
                
                console.log(`🔧 Меш "${mesh.name}":`);
                console.log(`  - Позиция: (${mesh.position.x}, ${mesh.position.y}, ${mesh.position.z})`);
                console.log(`  - Масштаб: (${mesh.scaling.x}, ${mesh.scaling.y}, ${mesh.scaling.z})`);
                console.log(`  - Вершин до трансформации: ${positions.length / 3}`);
                console.log(`  - Первые 3 вершины до: [${positions.slice(0, 3).join(', ')}]`);
                console.log(`  - Первые 3 вершины после: [${transformedPositions.slice(0, 3).join(', ')}]`);
                
                // Проверяем диапазон координат для этого меша
                let meshMinX = Infinity, meshMaxX = -Infinity;
                let meshMinY = Infinity, meshMaxY = -Infinity;
                let meshMinZ = Infinity, meshMaxZ = -Infinity;
                
                for (let i = 0; i < transformedPositions.length; i += 3) {
                    meshMinX = Math.min(meshMinX, transformedPositions[i]);
                    meshMaxX = Math.max(meshMaxX, transformedPositions[i]);
                    meshMinY = Math.min(meshMinY, transformedPositions[i + 1]);
                    meshMaxY = Math.max(meshMaxY, transformedPositions[i + 1]);
                    meshMinZ = Math.min(meshMinZ, transformedPositions[i + 2]);
                    meshMaxZ = Math.max(meshMaxZ, transformedPositions[i + 2]);
                }
                
                console.log(`  - Диапазон после трансформации: X[${meshMinX.toFixed(3)}, ${meshMaxX.toFixed(3)}] Y[${meshMinY.toFixed(3)}, ${meshMaxY.toFixed(3)}] Z[${meshMinZ.toFixed(3)}, ${meshMaxZ.toFixed(3)}]`);

                // Добавляем трансформированные вершины
                allVertices.push(...transformedPositions);

                // Добавляем индексы с учетом смещения
                for (const index of indices) {
                    allIndices.push(index + vertexOffset);
                }

                vertexOffset += transformedPositions.length / 3;
            }
        }

        if (allVertices.length === 0) {
            throw new Error('Не найдены данные вершин в предоставленных мешах');
        }

        // Освобождаем предыдущий raycaster если есть
        if (this.raycaster) {
            this.raycaster.free();
        }

        // Создаем новый raycaster
        const vertices = new Float32Array(allVertices);
        const indexArray = new Uint32Array(allIndices);
        
        console.log(`🔍 Отладочная информация:`);
        console.log(`  - Вершин: ${vertices.length / 3}`);
        console.log(`  - Треугольников: ${allIndices.length / 3}`);
        console.log(`  - Первые 6 вершин: [${vertices.slice(0, 6).join(', ')}]`);
        console.log(`  - Первые 9 индексов: [${indexArray.slice(0, 9).join(', ')}]`);
        
        // Проверяем диапазон координат
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        
        for (let i = 0; i < vertices.length; i += 3) {
            minX = Math.min(minX, vertices[i]);
            maxX = Math.max(maxX, vertices[i]);
            minY = Math.min(minY, vertices[i + 1]);
            maxY = Math.max(maxY, vertices[i + 1]);
            minZ = Math.min(minZ, vertices[i + 2]);
            maxZ = Math.max(maxZ, vertices[i + 2]);
        }
        
        console.log(`  - Диапазон координат:`);
        console.log(`    X: [${minX.toFixed(3)}, ${maxX.toFixed(3)}]`);
        console.log(`    Y: [${minY.toFixed(3)}, ${maxY.toFixed(3)}]`);
        console.log(`    Z: [${minZ.toFixed(3)}, ${maxZ.toFixed(3)}]`);
        
        this.raycaster = new wasmExports.RayCaster(vertices, indexArray);

        console.log(`✅ RayCaster создан для ${meshes.length} мешей с ${vertices.length / 3} вершинами и ${allIndices.length / 3} треугольниками`);
    }

    /**
     * Выполняет ray casting от камеры к точке на экране
     */
    castRayFromScreen(
        scene: BABYLON.Scene,
        screenX: number,
        screenY: number,
        camera: BABYLON.Camera
    ): HitResult | null {
        if (!this.raycaster) {
            throw new Error('RayCaster не создан. Вызовите createFromBabylonMesh() сначала.');
        }

        // Создаем луч от камеры через точку на экране
        // screenX и screenY нормализованы (-1 до 1), но createPickingRay ожидает пиксельные координаты
        const canvas = scene.getEngine().getRenderingCanvas();
        if (!canvas) {
            throw new Error('Canvas не найден');
        }

        // Преобразуем нормализованные координаты в пиксельные
        const pixelX = (screenX + 1) * 0.5 * canvas.clientWidth;
        const pixelY = (1 - screenY) * 0.5 * canvas.clientHeight;
        
        const ray = scene.createPickingRay(pixelX, pixelY, BABYLON.Matrix.Identity(), camera);

        return this.castRay(ray.origin, ray.direction);
    }

    /**
     * Выполняет ray casting с заданной точки и направления
     */
    castRay(origin: BABYLON.Vector3, direction: BABYLON.Vector3): HitResult | null {
        if (!this.raycaster) {
            throw new Error('RayCaster не создан. Вызовите createFromBabylonMesh() сначала.');
        }

        const result = this.raycaster.cast_ray(
            origin.x, origin.y, origin.z,
            direction.x, direction.y, direction.z
        );

        return this.parseHitResult(result);
    }

    /**
     * Выполняет батчевое ray casting
     */
    castRaysBatch(origins: BABYLON.Vector3[], directions: BABYLON.Vector3[]): BatchHitResult {
        if (!this.raycaster) {
            throw new Error('RayCaster не создан. Вызовите createFromBabylonMesh() сначала.');
        }

        if (origins.length !== directions.length) {
            throw new Error('Количество начальных точек должно совпадать с количеством направлений');
        }

        // Конвертируем в плоские массивы
        const rayOrigins = new Float32Array(origins.length * 3);
        const rayDirections = new Float32Array(directions.length * 3);

        for (let i = 0; i < origins.length; i++) {
            rayOrigins[i * 3] = origins[i].x;
            rayOrigins[i * 3 + 1] = origins[i].y;
            rayOrigins[i * 3 + 2] = origins[i].z;

            rayDirections[i * 3] = directions[i].x;
            rayDirections[i * 3 + 1] = directions[i].y;
            rayDirections[i * 3 + 2] = directions[i].z;
        }

        const results = this.raycaster.cast_rays_batch(rayOrigins, rayDirections);
        
        const hits: HitResult[] = [];
        for (let i = 0; i < origins.length; i++) {
            const offset = i * 8;
            const hitResult = this.parseHitResult(results.slice(offset, offset + 8));
            hits.push(hitResult);
        }

        return { hits };
    }

    /**
     * Парсит результат ray casting
     */
    private parseHitResult(result: Float32Array): HitResult {
        const hit = result[0] === 1.0;
        const distance = result[1];
        const pointX = result[2];
        const pointY = result[3];
        const pointZ = result[4];
        const normalX = result[5];
        const normalY = result[6];
        const normalZ = result[7];

        return {
            hit,
            distance: hit ? distance : -1,
            point: { x: pointX, y: pointY, z: pointZ },
            normal: { x: normalX, y: normalY, z: normalZ }
        };
    }

    /**
     * Освобождает ресурсы
     */
    dispose(): void {
        if (this.raycaster) {
            this.raycaster.free();
            this.raycaster = null;
        }
    }
}

// Экспортируем синглтон для удобства использования
export const rayCasterService = new RayCasterService();

import * as BABYLON from "babylonjs";
import { rayCasterService } from "./RayCasterService.js";
import type { HitResult } from "./RayCasterService.js";
import { BabylonUtils, FPSManager } from "./BabylonUtils.js";

// Глобальные переменные для управления визуализацией
let currentVisualizations: BABYLON.Mesh[] = [];
let infoPanel: HTMLDivElement;
let controlButtons: HTMLDivElement;
let fpsManager: FPSManager;

// Система анимации мешей
class MeshAnimator {
    private animatedMeshes: Map<string, {
        mesh: BABYLON.Mesh;
        originalY: number;
        amplitude: number;
        speed: number;
        isAnimating: boolean;
    }> = new Map();
    
    private needsRayCasterUpdate: boolean = false;
    private lastUpdateTime: number = 0;
    private updateInterval: number = 100; // Обновляем RayCaster каждые 100мс (можно настроить)
    private statusElement: HTMLDivElement | null = null;

    /**
     * Добавляет меш для анимации
     */
    addMesh(mesh: BABYLON.Mesh, amplitude: number = 1, speed: number = 2): void {
        this.animatedMeshes.set(mesh.name, {
            mesh,
            originalY: mesh.position.y,
            amplitude,
            speed,
            isAnimating: false
        });
        console.log(`🎭 Добавлен меш "${mesh.name}" для анимации`);
    }

    /**
     * Запускает анимацию для меша
     */
    startAnimation(meshName: string): void {
        const animData = this.animatedMeshes.get(meshName);
        if (animData && !animData.isAnimating) {
            animData.isAnimating = true;
            this.needsRayCasterUpdate = true;
            console.log(`▶️ Запущена анимация для "${meshName}"`);
        }
    }

    /**
     * Останавливает анимацию для меша
     */
    stopAnimation(meshName: string): void {
        const animData = this.animatedMeshes.get(meshName);
        if (animData && animData.isAnimating) {
            animData.isAnimating = false;
            animData.mesh.position.y = animData.originalY;
            console.log(`⏹️ Остановлена анимация для "${meshName}"`);
        }
    }

    /**
     * Переключает анимацию для меша
     */
    toggleAnimation(meshName: string): void {
        const animData = this.animatedMeshes.get(meshName);
        if (animData) {
            if (animData.isAnimating) {
                this.stopAnimation(meshName);
            } else {
                this.startAnimation(meshName);
            }
        }
    }

    /**
     * Обновляет анимацию (вызывать каждый кадр)
     */
    update(deltaTime: number): void {
        let hasAnimatingMeshes = false;
        
        this.animatedMeshes.forEach((animData) => {
            if (animData.isAnimating) {
                hasAnimatingMeshes = true;
                // Используем deltaTime для плавной анимации
                const time = Date.now() * 0.001 * animData.speed;
                animData.mesh.position.y = animData.originalY + Math.sin(time) * animData.amplitude;
            }
        });
        
        // Автоматически обновляем RayCaster при анимации
        if (hasAnimatingMeshes && this.needsRayCasterUpdate) {
            const currentTime = Date.now();
            if (currentTime - this.lastUpdateTime >= this.updateInterval) {
                this.updateRayCaster();
                this.lastUpdateTime = currentTime;
                this.needsRayCasterUpdate = false;
            }
        }
    }

    /**
     * Получает список анимированных мешей
     */
    getAnimatedMeshes(): string[] {
        return Array.from(this.animatedMeshes.keys());
    }

    /**
     * Проверяет, анимируется ли меш
     */
    isMeshAnimating(meshName: string): boolean {
        const animData = this.animatedMeshes.get(meshName);
        return animData ? animData.isAnimating : false;
    }

    /**
     * Устанавливает интервал обновления RayCaster
     */
    setUpdateInterval(intervalMs: number): void {
        this.updateInterval = Math.max(50, intervalMs); // Минимум 50мс
        console.log(`⚙️ Интервал обновления RayCaster установлен: ${this.updateInterval}мс`);
    }

    /**
     * Очищает все анимации
     */
    clearAll(): void {
        this.animatedMeshes.forEach((animData) => {
            animData.isAnimating = false;
            animData.mesh.position.y = animData.originalY;
        });
        this.needsRayCasterUpdate = true; // Нужно обновить RayCaster после остановки
        console.log("🧹 Все анимации остановлены");
    }

    /**
     * Принудительно обновляет RayCaster
     */
    forceUpdateRayCaster(): void {
        this.needsRayCasterUpdate = true;
        this.updateRayCaster();
        console.log("🔄 RayCaster принудительно обновлен");
    }

    /**
     * Создает индикатор статуса RayCaster
     */
    createStatusIndicator(): void {
        if (this.statusElement) return;

        this.statusElement = document.createElement('div');
        this.statusElement.id = 'raycaster-status';
        this.statusElement.style.position = 'absolute';
        this.statusElement.style.bottom = '10px';
        this.statusElement.style.right = '10px';
        this.statusElement.style.background = 'rgba(0, 0, 0, 0.8)';
        this.statusElement.style.color = '#00ff00';
        this.statusElement.style.padding = '5px 10px';
        this.statusElement.style.borderRadius = '5px';
        this.statusElement.style.fontFamily = 'Arial, sans-serif';
        this.statusElement.style.fontSize = '12px';
        this.statusElement.style.zIndex = '1001';
        this.statusElement.style.border = '1px solid #00ff00';
        this.statusElement.textContent = 'RayCaster: Готов';

        document.body.appendChild(this.statusElement);
    }

    /**
     * Обновляет индикатор статуса
     */
    updateStatus(message: string, color: string = '#00ff00'): void {
        if (this.statusElement) {
            this.statusElement.textContent = `RayCaster: ${message}`;
            this.statusElement.style.color = color;
            this.statusElement.style.borderColor = color;
        }
    }

    /**
     * Обновляет RayCaster при движении объектов
     */
    updateRayCaster(): void {
        // Получаем все меши из аниматора
        const meshes: BABYLON.Mesh[] = [];
        this.animatedMeshes.forEach((animData) => {
            meshes.push(animData.mesh);
        });
        
        // Добавляем землю, если она есть
        const scene = meshes[0]?.getScene();
        if (scene) {
            const ground = scene.getMeshByName('ground') as BABYLON.Mesh;
            if (ground && !meshes.includes(ground)) {
                meshes.push(ground);
            }
        }

        // Обновляем RayCaster с новыми позициями
        try {
            this.updateStatus('Обновление...', '#ffaa00');
            const startTime = performance.now();
            rayCasterService.createFromBabylonMeshes(meshes as any);
            const endTime = performance.now();
            const duration = endTime - startTime;
            this.updateStatus('Готов', '#00ff00');
            console.log(`🔄 RayCaster обновлен с новыми позициями объектов (${duration.toFixed(2)}мс)`);
        } catch (error) {
            this.updateStatus('Ошибка', '#ff0000');
            console.error("❌ Ошибка обновления RayCaster:", error);
        }
    }
}

let meshAnimator: MeshAnimator;

// Делаем аниматор доступным глобально для кнопок
declare global {
    interface Window {
        meshAnimator: MeshAnimator;
    }
}

// Определяем тип сцены по URL параметрам
function getSceneType(): 'wasm' | 'babylon' {
    const urlParams = new URLSearchParams(window.location.search);
    const kind = urlParams.get('kind');
    return kind === 'babylon' ? 'babylon' : 'wasm';
}

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
const engine = new BABYLON.Engine(canvas, true);

// Создает сцену с WASM RayCaster
const createWasmScene = async function () {
    // Создаем сцену
    const scene = new BABYLON.Scene(engine);
    
    // Создаем камеру
    const camera = new BABYLON.FreeCamera("camera1", 
        new BABYLON.Vector3(0, 5, -10), scene);
    camera.setTarget(BABYLON.Vector3.Zero());
    camera.attachControl(canvas, true);
    
    // Создаем освещение
    const light = new BABYLON.HemisphericLight("light", 
        new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.7;
    
    // Создаем объекты сцены
    const sphere = BABYLON.MeshBuilder.CreateSphere("sphere", 
        {diameter: 2, segments: 32}, scene);
    sphere.position.y = 1;
    
    const ground = BABYLON.MeshBuilder.CreateGround("ground", 
        {width: 6, height: 6}, scene);
    
    // Добавляем еще несколько объектов для демонстрации
    const box = BABYLON.MeshBuilder.CreateBox("box", {size: 1.5}, scene);
    box.position = new BABYLON.Vector3(3, 0.75, 0);
    
    const cylinder = BABYLON.MeshBuilder.CreateCylinder("cylinder", {height: 2, diameter: 1}, scene);
    cylinder.position = new BABYLON.Vector3(-3, 1, 0);
    
    // Создаем материалы
    const sphereMaterial = new BABYLON.StandardMaterial("sphereMaterial", scene);
    sphereMaterial.diffuseColor = BABYLON.Color3.Blue();
    sphere.material = sphereMaterial;
    
    const boxMaterial = new BABYLON.StandardMaterial("boxMaterial", scene);
    boxMaterial.diffuseColor = BABYLON.Color3.Red();
    box.material = boxMaterial;
    
    const cylinderMaterial = new BABYLON.StandardMaterial("cylinderMaterial", scene);
    cylinderMaterial.diffuseColor = BABYLON.Color3.Green();
    cylinder.material = cylinderMaterial;
    
    // Инициализируем RayCaster
    try {
        await rayCasterService.initialize();
        
        // Создаем RayCaster для всех мешей в сцене
        const meshes = [sphere, ground, box, cylinder] as BABYLON.Mesh[];
        rayCasterService.createFromBabylonMeshes(meshes as any);
        
        console.log("✅ RayCaster успешно инициализирован для сцены");
    } catch (error) {
        console.error("❌ Ошибка инициализации RayCaster:", error);
    }
    
    // Создаем UI элементы
    infoPanel = BabylonUtils.createInfoPanel(scene);
    controlButtons = BabylonUtils.createControlButtons(scene);
    
    // Инициализируем FPS счетчик
    fpsManager = new FPSManager();
    fpsManager.createFPSDisplay();
    
    // Инициализируем аниматор мешей
    meshAnimator = new MeshAnimator();
    window.meshAnimator = meshAnimator;
    
    // Создаем индикатор статуса RayCaster
    meshAnimator.createStatusIndicator();
    
    // Добавляем меши для анимации с разными параметрами
    meshAnimator.addMesh(sphere, 1.5, 1.5); // Сфера - большая амплитуда, медленная скорость
    meshAnimator.addMesh(box, 0.8, 2.5);    // Коробка - средняя амплитуда, быстрая скорость
    meshAnimator.addMesh(cylinder, 1.2, 2.0); // Цилиндр - средняя амплитуда и скорость
    
    // Настраиваем обработчики событий
    setupEventHandlers(scene, camera);
    
    // Делаем меши интерактивными
    makeMeshesInteractive(scene, [sphere, box, cylinder, ground]);
    
    return scene;
};

function setupEventHandlers(scene: BABYLON.Scene, camera: BABYLON.Camera) {
    // Обработчик клика по сцене
    scene.onPointerObservable.add((pointerInfo) => {
        if (pointerInfo.type === BABYLON.PointerEventTypes.POINTERDOWN) {
            handleSceneClick(scene, camera, pointerInfo);
        }
    });
    
    // Обработчики для кнопок управления
    const perfButton = controlButtons.querySelector('#performance-test-button');
    if (perfButton) {
        perfButton.addEventListener('click', () => runPerformanceTest(scene, camera));
    }
    
    const clearButton = controlButtons.querySelector('#clear-visualization-button');
    if (clearButton) {
        clearButton.addEventListener('click', clearVisualizations);
    }
}

function handleSceneClick(scene: BABYLON.Scene, camera: BABYLON.Camera, pointerInfo: BABYLON.PointerInfo) {
    const pickResult = scene.pick(pointerInfo.event.offsetX, pointerInfo.event.offsetY);
    
    if (pickResult && pickResult.hit && pickResult.pickedMesh) {
        // Получаем координаты клика в нормализованном виде (-1 до 1)
        const x = (pointerInfo.event.offsetX / canvas.clientWidth) * 2 - 1;
        const y = 1 - (pointerInfo.event.offsetY / canvas.clientHeight) * 2;
        
        const hitResult = rayCasterService.castRayFromScreen(scene as any, x, y, camera as any);
        
        if (hitResult && hitResult.hit) {
            console.log("🎯 Попадание:", hitResult);
            
            // Обновляем информацию
            BabylonUtils.updateInfoPanel(infoPanel, hitResult);
            
            // Создаем визуализацию
            createHitVisualization(scene, camera, hitResult, x, y);
        } else {
            console.log("❌ Промах");
            BabylonUtils.updateInfoPanel(infoPanel, null);
        }
    }
}

function createHitVisualization(
    scene: BABYLON.Scene, 
    camera: BABYLON.Camera, 
    hitResult: HitResult, 
    screenX: number, 
    screenY: number
) {
    // Очищаем предыдущие визуализации
    clearVisualizations();
    
    // Создаем луч от камеры
    const ray = BABYLON.Ray.CreateNewFromTo(
        camera.position,
        BABYLON.Vector3.TransformCoordinates(
            new BABYLON.Vector3(screenX, screenY, 0),
            camera.getViewMatrix().clone().invert()
        )
    );
    
    // Визуализируем луч
    const rayLine = BabylonUtils.createRayVisualization(
        scene, 
        ray.origin, 
        ray.direction, 
        hitResult.distance,
        BABYLON.Color3.Red(),
        "hitRay"
    );
    currentVisualizations.push(rayLine);
    
    // Визуализируем точку попадания
    const hitPoint = new BABYLON.Vector3(hitResult.point.x, hitResult.point.y, hitResult.point.z);
    const normal = new BABYLON.Vector3(hitResult.normal.x, hitResult.normal.y, hitResult.normal.z);
    
    const { sphere, normalLine } = BabylonUtils.createHitPointVisualization(
        scene, 
        hitPoint, 
        normal, 
        "hitPoint"
    );
    currentVisualizations.push(sphere, normalLine);
}

function makeMeshesInteractive(scene: BABYLON.Scene, meshes: BABYLON.Mesh[]) {
    meshes.forEach(mesh => {
        // Добавляем двойной клик для запуска/остановки анимации
        mesh.actionManager = mesh.actionManager || new BABYLON.ActionManager(scene);
        
        // Обработчик двойного клика для анимации
        mesh.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
            BABYLON.ActionManager.OnDoublePickTrigger,
            () => {
                if (meshAnimator) {
                    meshAnimator.toggleAnimation(mesh.name);
                    console.log(`🎭 Переключена анимация для "${mesh.name}"`);
                }
            }
        ));

        BabylonUtils.createInteractiveMesh(
            scene,
            mesh,
            (hoveredMesh) => {
                console.log(`🖱️ Наведение на ${hoveredMesh.name}`);
            },
            (leftMesh) => {
                console.log(`👋 Убрали курсор с ${leftMesh.name}`);
            }
        );
    });
}

function clearVisualizations() {
    currentVisualizations.forEach(mesh => {
        mesh.dispose();
    });
    currentVisualizations = [];
}

function runPerformanceTest(_scene: BABYLON.Scene, _camera: BABYLON.Camera) {
    try {
        console.log('🧪 Запуск теста производительности WASM RayCaster...');
        
        const numRays = 1000;
        const origins: BABYLON.Vector3[] = [];
        const directions: BABYLON.Vector3[] = [];
        
        // Генерируем случайные лучи
        for (let i = 0; i < numRays; i++) {
            const x = (Math.random() - 0.5) * 10;
            const y = (Math.random() - 0.5) * 10;
            const z = -Math.random() * 5 - 5;
            
            origins.push(new BABYLON.Vector3(x, y, z));
            directions.push(new BABYLON.Vector3(0, 0, 1));
        }
        
        const startTime = performance.now();
        const results = rayCasterService.castRaysBatch(origins as any, directions as any);
        const endTime = performance.now();
        
        const duration = endTime - startTime;
        const hits = results.hits.filter(h => h.hit).length;
        
        const perfInfo = `
            <h4>🚀 Тест производительности WASM RayCaster</h4>
            <p>Лучей: ${numRays}</p>
            <p>Время: ${duration.toFixed(2)} мс</p>
            <p>Скорость: ${(numRays / duration * 1000).toLocaleString()} лучей/сек</p>
            <p>Попаданий: ${hits}</p>
            <p>Тип: WASM RayCaster</p>
        `;
        
        BabylonUtils.updateInfoPanel(infoPanel, { custom: true, info: perfInfo });
        
        console.log(`🚀 WASM Производительность: ${(numRays / duration * 1000).toLocaleString()} лучей/сек, в ${duration.toFixed(2)} мс`);
        
    } catch (error) {
        console.error('❌ Ошибка в тесте производительности:', error);
        BabylonUtils.updateInfoPanel(infoPanel, { 
            custom: true, 
            info: `
                <h4>❌ Ошибка теста производительности</h4>
                <p>Проверьте консоль для деталей</p>
                <p>Возможно, RayCaster не инициализирован</p>
            ` 
        });
    }
}

// Создает сцену с нативными Babylon.js RayCasts
const createBabylonScene = async function () {
    // Создаем сцену
    const scene = new BABYLON.Scene(engine);
    
    // Создаем камеру
    const camera = new BABYLON.FreeCamera("camera1", 
        new BABYLON.Vector3(0, 5, -10), scene);
    camera.setTarget(BABYLON.Vector3.Zero());
    camera.attachControl(canvas, true);
    
    // Создаем освещение
    const light = new BABYLON.HemisphericLight("light", 
        new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.7;
    
    // Создаем объекты сцены
    const sphere = BABYLON.MeshBuilder.CreateSphere("sphere", 
        {diameter: 2, segments: 32}, scene);
    sphere.position.y = 1;
    
    const ground = BABYLON.MeshBuilder.CreateGround("ground", 
        {width: 6, height: 6}, scene);
    
    // Добавляем еще несколько объектов для демонстрации
    const box = BABYLON.MeshBuilder.CreateBox("box", {size: 1.5}, scene);
    box.position = new BABYLON.Vector3(3, 0.75, 0);
    
    const cylinder = BABYLON.MeshBuilder.CreateCylinder("cylinder", {height: 2, diameter: 1}, scene);
    cylinder.position = new BABYLON.Vector3(-3, 1, 0);
    
    // Создаем материалы
    const sphereMaterial = new BABYLON.StandardMaterial("sphereMaterial", scene);
    sphereMaterial.diffuseColor = BABYLON.Color3.Blue();
    sphere.material = sphereMaterial;
    
    const boxMaterial = new BABYLON.StandardMaterial("boxMaterial", scene);
    boxMaterial.diffuseColor = BABYLON.Color3.Red();
    box.material = boxMaterial;
    
    const cylinderMaterial = new BABYLON.StandardMaterial("cylinderMaterial", scene);
    cylinderMaterial.diffuseColor = BABYLON.Color3.Green();
    cylinder.material = cylinderMaterial;
    
    // Создаем UI элементы
    infoPanel = BabylonUtils.createInfoPanel(scene);
    controlButtons = BabylonUtils.createControlButtons(scene);
    
    // Инициализируем FPS счетчик
    fpsManager = new FPSManager();
    fpsManager.createFPSDisplay();
    
    // Инициализируем аниматор мешей
    meshAnimator = new MeshAnimator();
    window.meshAnimator = meshAnimator;
    
    // Создаем индикатор статуса RayCaster
    meshAnimator.createStatusIndicator();
    
    // Добавляем меши для анимации с разными параметрами
    meshAnimator.addMesh(sphere, 1.5, 1.5); // Сфера - большая амплитуда, медленная скорость
    meshAnimator.addMesh(box, 0.8, 2.5);    // Коробка - средняя амплитуда, быстрая скорость
    meshAnimator.addMesh(cylinder, 1.2, 2.0); // Цилиндр - средняя амплитуда и скорость
    
    // Настраиваем обработчики событий для Babylon.js сцены
    setupBabylonEventHandlers(scene, camera);
    
    // Делаем меши интерактивными
    makeMeshesInteractive(scene, [sphere, box, cylinder, ground]);
    
    console.log("✅ Babylon.js сцена инициализирована с нативными ray casts");
    
    return scene;
};

// Обработчики событий для Babylon.js сцены
function setupBabylonEventHandlers(scene: BABYLON.Scene, camera: BABYLON.Camera) {
    // Обработчик клика по сцене
    scene.onPointerObservable.add((pointerInfo) => {
        if (pointerInfo.type === BABYLON.PointerEventTypes.POINTERDOWN) {
            handleBabylonSceneClick(scene, camera, pointerInfo);
        }
    });
    
    // Обработчики для кнопок управления
    const perfButton = controlButtons.querySelector('#performance-test-button');
    if (perfButton) {
        perfButton.addEventListener('click', () => runBabylonPerformanceTest(scene, camera));
    }
    
    const clearButton = controlButtons.querySelector('#clear-visualization-button');
    if (clearButton) {
        clearButton.addEventListener('click', clearVisualizations);
    }
}

// Обработчик кликов для Babylon.js сцены
function handleBabylonSceneClick(scene: BABYLON.Scene, camera: BABYLON.Camera, pointerInfo: BABYLON.PointerInfo) {
    const pickResult = scene.pick(pointerInfo.event.offsetX, pointerInfo.event.offsetY);
    
    if (pickResult && pickResult.hit && pickResult.pickedMesh) {
        console.log("🎯 Babylon.js попадание:", pickResult);
        
        // Обновляем информацию
        updateBabylonInfoPanel(pickResult);
        
        // Создаем визуализацию
        createBabylonHitVisualization(scene, camera, pickResult, pointerInfo.event.offsetX, pointerInfo.event.offsetY);
    } else {
        console.log("❌ Babylon.js промах");
        updateBabylonInfoPanel(null);
    }
}

// Обновляет информацию для Babylon.js сцены
function updateBabylonInfoPanel(pickResult: BABYLON.PickingInfo | null): void {
    const infoDiv = infoPanel.querySelector('#raycast-info');
    if (!infoDiv) return;

    if (pickResult && pickResult.hit && pickResult.pickedMesh) {
        const point = pickResult.pickedPoint!;
        const normal = pickResult.getNormal(true)!;
        
        infoDiv.innerHTML = `
            <p><strong>Babylon.js попадание!</strong></p>
            <p>Расстояние: ${pickResult.distance.toFixed(3)}</p>
            <p>Точка: (${point.x.toFixed(2)}, ${point.y.toFixed(2)}, ${point.z.toFixed(2)})</p>
            <p>Нормаль: (${normal.x.toFixed(2)}, ${normal.y.toFixed(2)}, ${normal.z.toFixed(2)})</p>
            <p>Меш: ${pickResult.pickedMesh.name}</p>
        `;
    } else {
        infoDiv.innerHTML = `
            <p>Нет попадания</p>
            <p>Кликните по объектам для ray casting</p>
        `;
    }
}

// Создает визуализацию для Babylon.js сцены
function createBabylonHitVisualization(
    scene: BABYLON.Scene, 
    camera: BABYLON.Camera, 
    pickResult: BABYLON.PickingInfo, 
    screenX: number, 
    screenY: number
) {
    // Очищаем предыдущие визуализации
    clearVisualizations();
    
    if (!pickResult.pickedPoint) return;
    
    // Создаем луч от камеры
    const ray = scene.createPickingRay(screenX, screenY, BABYLON.Matrix.Identity(), camera);
    
    // Визуализируем луч
    const rayLine = BabylonUtils.createRayVisualization(
        scene, 
        ray.origin, 
        ray.direction, 
        pickResult.distance,
        BABYLON.Color3.Blue(),
        "babylonHitRay"
    );
    currentVisualizations.push(rayLine);
    
    // Визуализируем точку попадания
    const hitPoint = pickResult.pickedPoint;
    const normal = pickResult.getNormal(true)!;
    
    const { sphere, normalLine } = BabylonUtils.createHitPointVisualization(
        scene, 
        hitPoint, 
        normal, 
        "babylonHitPoint"
    );
    currentVisualizations.push(sphere, normalLine);
}

// Тест производительности для Babylon.js ray casts
function runBabylonPerformanceTest(scene: BABYLON.Scene, _camera: BABYLON.Camera) {
    try {
        console.log('🧪 Запуск теста производительности Babylon.js...');
        
        const numRays = 1000;
        const startTime = performance.now();
        let hits = 0;
        
        // Выполняем множество ray casts используя Babylon.js
        for (let i = 0; i < numRays; i++) {
            const x = Math.random() * canvas.clientWidth;
            const y = Math.random() * canvas.clientHeight;
            const pickResult = scene.pick(x, y);
            if (pickResult && pickResult.hit) {
                hits++;
            }
        }
        
        const endTime = performance.now();
        const duration = endTime - startTime;
        
        const perfInfo = `
            <h4>🚀 Тест производительности Babylon.js</h4>
            <p>Лучей: ${numRays}</p>
            <p>Время: ${duration.toFixed(2)} мс</p>
            <p>Скорость: ${(numRays / duration * 1000).toLocaleString()} лучей/сек</p>
            <p>Попаданий: ${hits}</p>
            <p>Тип: Babylon.js нативные ray casts</p>
        `;
        
        BabylonUtils.updateInfoPanel(infoPanel, { custom: true, info: perfInfo });
        
        console.log(`🚀 Babylon.js производительность: ${(numRays / duration * 1000).toLocaleString()} лучей/сек, в ${duration.toFixed(2)} мс`);
        
    } catch (error) {
        console.error('❌ Ошибка в тесте производительности Babylon.js:', error);
        BabylonUtils.updateInfoPanel(infoPanel, { 
            custom: true, 
            info: `
                <h4>❌ Ошибка теста производительности</h4>
                <p>Проверьте консоль для деталей</p>
                <p>Ошибка в Babylon.js ray casting</p>
            ` 
        });
    }
}

// Основная функция создания сцены
const createScene = async function () {
    const sceneType = getSceneType();
    
    if (sceneType === 'babylon') {
        return await createBabylonScene();
    } else {
        return await createWasmScene();
    }
};

// Инициализация приложения
createScene().then(scene => {
    // Запуск рендер-цикла
    engine.runRenderLoop(() => {
        // Обновляем FPS счетчик
        fpsManager.update();
        
        // Обновляем анимацию мешей
        if (meshAnimator) {
            meshAnimator.update(engine.getDeltaTime());
        }
        
        // Рендерим сцену
        scene.render();
    });
    
    // Обработка изменения размера окна
    window.addEventListener("resize", () => {
        engine.resize();
    });
    
    const sceneType = getSceneType();
    console.log(`🎮 Приложение запущено! Тип сцены: ${sceneType.toUpperCase()}`);
    console.log("📊 FPS счетчик активен в правом верхнем углу.");
    console.log(`🔧 Используется: ${sceneType === 'babylon' ? 'Babylon.js нативные ray casts' : 'WASM RayCaster'}`);
}).catch(error => {
    console.error("❌ Ошибка инициализации приложения:", error);
});
import * as BABYLON from "babylonjs";

/**
 * Менеджер для отслеживания FPS
 */
export class FPSManager {
    private frameCount: number = 0;
    private lastTime: number = 0;
    private currentFPS: number = 0;
    private fpsHistory: number[] = [];
    private maxHistoryLength: number = 60; // Храним последние 60 значений
    private updateInterval: number = 1000; // Обновляем каждую секунду
    private lastUpdateTime: number = 0;
    private fpsElement: HTMLDivElement | null = null;

    constructor() {
        this.lastTime = performance.now();
        this.lastUpdateTime = this.lastTime;
    }

    /**
     * Обновляет счетчик FPS (вызывать каждый кадр)
     */
    update(): void {
        const currentTime = performance.now();
        this.frameCount++;

        // Обновляем FPS каждую секунду
        if (currentTime - this.lastUpdateTime >= this.updateInterval) {
            const deltaTime = currentTime - this.lastUpdateTime;
            this.currentFPS = Math.round((this.frameCount * 1000) / deltaTime);
            
            // Добавляем в историю
            this.fpsHistory.push(this.currentFPS);
            if (this.fpsHistory.length > this.maxHistoryLength) {
                this.fpsHistory.shift();
            }

            // Обновляем UI
            this.updateFPSDisplay();

            // Сбрасываем счетчики
            this.frameCount = 0;
            this.lastUpdateTime = currentTime;
        }
    }

    /**
     * Получает текущий FPS
     */
    getFPS(): number {
        return this.currentFPS;
    }

    /**
     * Получает средний FPS из истории
     */
    getAverageFPS(): number {
        if (this.fpsHistory.length === 0) return 0;
        const sum = this.fpsHistory.reduce((a, b) => a + b, 0);
        return Math.round(sum / this.fpsHistory.length);
    }

    /**
     * Получает минимальный FPS из истории
     */
    getMinFPS(): number {
        if (this.fpsHistory.length === 0) return 0;
        return Math.min(...this.fpsHistory);
    }

    /**
     * Создает UI элемент для отображения FPS
     */
    createFPSDisplay(): HTMLDivElement {
        const fpsElement = document.createElement('div');
        fpsElement.id = 'fps-counter';
        fpsElement.style.position = 'absolute';
        fpsElement.style.top = '10px';
        fpsElement.style.right = '10px';
        fpsElement.style.background = 'rgba(0, 0, 0, 0.8)';
        fpsElement.style.color = '#00ff00';
        fpsElement.style.padding = '8px 12px';
        fpsElement.style.borderRadius = '5px';
        fpsElement.style.fontFamily = 'Arial, sans-serif';
        fpsElement.style.fontSize = '14px';
        fpsElement.style.fontWeight = 'bold';
        fpsElement.style.zIndex = '1001';
        fpsElement.style.minWidth = '120px';
        fpsElement.style.textAlign = 'center';
        fpsElement.style.border = '1px solid #00ff00';
        fpsElement.style.boxShadow = '0 0 10px rgba(0, 255, 0, 0.3)';

        this.fpsElement = fpsElement;
        this.updateFPSDisplay();
        
        document.body.appendChild(fpsElement);
        return fpsElement;
    }

    /**
     * Обновляет отображение FPS
     */
    private updateFPSDisplay(): void {
        if (!this.fpsElement) return;

        const avgFPS = this.getAverageFPS();
        const minFPS = this.getMinFPS();
        
        // Определяем цвет в зависимости от FPS
        let color = '#00ff00'; // Зеленый - хорошо
        if (this.currentFPS < 30) {
            color = '#ff0000'; // Красный - плохо
        } else if (this.currentFPS < 60) {
            color = '#ffaa00'; // Желтый - средне
        }

        this.fpsElement.style.color = color;
        this.fpsElement.style.borderColor = color;
        this.fpsElement.style.boxShadow = `0 0 10px ${color}33`;

        this.fpsElement.innerHTML = `
            <div style="font-size: 16px; margin-bottom: 2px;">FPS</div>
            <div style="font-size: 20px; margin-bottom: 2px;">${this.currentFPS}</div>
            <div style="font-size: 10px; opacity: 0.8;">
                Средн: ${avgFPS} | Мин: ${minFPS}
            </div>
        `;
    }

    /**
     * Удаляет UI элемент FPS
     */
    remove(): void {
        if (this.fpsElement) {
            this.fpsElement.remove();
            this.fpsElement = null;
        }
    }
}

/**
 * Утилиты для работы с Babylon.js и RayCaster
 */
export class BabylonUtils {
    /**
     * Создает визуализацию луча в сцене
     */
    static createRayVisualization(
        scene: BABYLON.Scene,
        origin: BABYLON.Vector3,
        direction: BABYLON.Vector3,
        distance: number = 10,
        color: BABYLON.Color3 = BABYLON.Color3.Red(),
        name: string = "ray"
    ): BABYLON.LinesMesh {
        const endPoint = origin.add(direction.scale(distance));
        
        const points = [origin, endPoint];
        const colors = [
            new BABYLON.Color4(color.r, color.g, color.b, 1),
            new BABYLON.Color4(color.r, color.g, color.b, 1)
        ];
        
        const rayLine = BABYLON.MeshBuilder.CreateLines(name, {
            points: points,
            colors: colors
        }, scene);
        
        return rayLine;
    }

    /**
     * Создает визуализацию точки пересечения
     */
    static createHitPointVisualization(
        scene: BABYLON.Scene,
        point: BABYLON.Vector3,
        normal: BABYLON.Vector3,
        name: string = "hitPoint"
    ): { sphere: BABYLON.Mesh; normalLine: BABYLON.LinesMesh } {
        // Сфера в точке пересечения
        const sphere = BABYLON.MeshBuilder.CreateSphere(name + "_sphere", {
            diameter: 0.2,
            segments: 8
        }, scene);
        sphere.position = point.clone();
        sphere.material = new BABYLON.StandardMaterial(name + "_material", scene);
        (sphere.material as BABYLON.StandardMaterial).diffuseColor = BABYLON.Color3.Green();
        (sphere.material as BABYLON.StandardMaterial).emissiveColor = BABYLON.Color3.Green().scale(0.3);

        // Линия нормали
        const normalEnd = point.add(normal.scale(0.5));
        const normalLine = BABYLON.MeshBuilder.CreateLines(name + "_normal", {
            points: [point, normalEnd],
            colors: [
                new BABYLON.Color4(1, 1, 0, 1), // Yellow
                new BABYLON.Color4(1, 1, 0, 1)  // Yellow
            ]
        }, scene);

        return { sphere, normalLine };
    }

    /**
     * Создает интерактивный меш с подсветкой при наведении
     */
    static createInteractiveMesh(
        scene: BABYLON.Scene,
        mesh: BABYLON.Mesh,
        onHover?: (mesh: BABYLON.Mesh) => void,
        onLeave?: (mesh: BABYLON.Mesh) => void
    ): void {
        const originalMaterial = mesh.material;
        const highlightMaterial = new BABYLON.StandardMaterial(mesh.name + "_highlight", scene);
        highlightMaterial.diffuseColor = BABYLON.Color3.Yellow();
        highlightMaterial.emissiveColor = BABYLON.Color3.Yellow().scale(0.2);

        mesh.actionManager = new BABYLON.ActionManager(scene);
        
        // Исправляем действие для установки материала
        mesh.actionManager.registerAction(new BABYLON.SetValueAction(
            BABYLON.ActionManager.OnPointerOverTrigger,
            mesh,
            "material",
            highlightMaterial
        ));

        mesh.actionManager.registerAction(new BABYLON.SetValueAction(
            BABYLON.ActionManager.OnPointerOutTrigger,
            mesh,
            "material",
            originalMaterial
        ));

        if (onHover) {
            mesh.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
                BABYLON.ActionManager.OnPointerOverTrigger,
                () => onHover(mesh)
            ));
        }

        if (onLeave) {
            mesh.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
                BABYLON.ActionManager.OnPointerOutTrigger,
                () => onLeave(mesh)
            ));
        }
    }

    /**
     * Создает информационную панель для отображения результатов ray casting
     */
    static createInfoPanel(_scene: BABYLON.Scene): HTMLDivElement {
        const infoPanel = document.createElement('div');
        infoPanel.style.position = 'absolute';
        infoPanel.style.top = '10px';
        infoPanel.style.left = '10px';
        infoPanel.style.background = 'rgba(0, 0, 0, 0.8)';
        infoPanel.style.color = 'white';
        infoPanel.style.padding = '10px';
        infoPanel.style.borderRadius = '5px';
        infoPanel.style.fontFamily = 'Arial, sans-serif';
        infoPanel.style.fontSize = '14px';
        infoPanel.style.zIndex = '1000';
        infoPanel.style.maxWidth = '300px';
        // Определяем тип сцены по URL параметрам
        const urlParams = new URLSearchParams(window.location.search);
        const kind = urlParams.get('kind');
        const sceneType = kind === 'babylon' ? 'Babylon.js' : 'WASM';
        
        infoPanel.innerHTML = `
            <h3 style="margin: 0 0 10px 0; color: #4CAF50;">RayCaster Demo - ${sceneType}</h3>
            <div id="raycast-info">
                <p>Кликните по объектам для ray casting</p>
                <p><strong>Двойной клик</strong> по мешу для анимации</p>
                <p><strong>RayCaster</strong> автоматически обновляется при движении</p>
                <p>Используйте кнопки внизу для управления</p>
                <p>Используйте мышь для поворота камеры</p>
                <p>Колесо мыши для масштабирования</p>
            </div>
        `;
        
        document.body.appendChild(infoPanel);
        return infoPanel;
    }

    /**
     * Обновляет информацию на панели
     */
    static updateInfoPanel(panel: HTMLDivElement, hitResult: any): void {
        const infoDiv = panel.querySelector('#raycast-info');
        if (!infoDiv) return;

        if (hitResult && hitResult.hit) {
            infoDiv.innerHTML = `
                <p><strong>Попадание!</strong></p>
                <p>Расстояние: ${hitResult.distance.toFixed(3)}</p>
                <p>Точка: (${hitResult.point.x.toFixed(2)}, ${hitResult.point.y.toFixed(2)}, ${hitResult.point.z.toFixed(2)})</p>
                <p>Нормаль: (${hitResult.normal.x.toFixed(2)}, ${hitResult.normal.y.toFixed(2)}, ${hitResult.normal.z.toFixed(2)})</p>
            `;
        } else {
            infoDiv.innerHTML = `
                <p>Нет попадания</p>
                <p>Кликните по объектам для ray casting</p>
            `;
        }
    }

    /**
     * Создает кнопки управления
     */
    static createControlButtons(_scene: BABYLON.Scene): HTMLDivElement {
        const buttonPanel = document.createElement('div');
        buttonPanel.style.position = 'absolute';
        buttonPanel.style.bottom = '10px';
        buttonPanel.style.left = '10px';
        buttonPanel.style.zIndex = '1000';

        const createButton = (text: string, onClick: () => void, color: string = '#4CAF50') => {
            const button = document.createElement('button');
            button.textContent = text;
            button.style.margin = '5px';
            button.style.padding = '8px 16px';
            button.style.background = color;
            button.style.color = 'white';
            button.style.border = 'none';
            button.style.borderRadius = '4px';
            button.style.cursor = 'pointer';
            button.style.fontSize = '12px';
            button.addEventListener('click', onClick);
            return button;
        };

        // Создаем группу кнопок для анимации
        const animationGroup = document.createElement('div');
        animationGroup.style.marginBottom = '10px';
        animationGroup.style.padding = '5px';
        animationGroup.style.background = 'rgba(0, 0, 0, 0.3)';
        animationGroup.style.borderRadius = '5px';
        animationGroup.style.border = '1px solid #4CAF50';

        const animationTitle = document.createElement('div');
        animationTitle.textContent = 'Анимация мешей:';
        animationTitle.style.color = '#4CAF50';
        animationTitle.style.fontWeight = 'bold';
        animationTitle.style.marginBottom = '5px';
        animationTitle.style.fontSize = '14px';
        animationGroup.appendChild(animationTitle);

        // Кнопки для анимации каждого меша
        animationGroup.appendChild(createButton('🎯 Сфера', () => {
            if (window.meshAnimator) {
                window.meshAnimator.toggleAnimation('sphere');
            }
        }, '#2196F3'));

        animationGroup.appendChild(createButton('📦 Коробка', () => {
            if (window.meshAnimator) {
                window.meshAnimator.toggleAnimation('box');
            }
        }, '#FF9800'));

        animationGroup.appendChild(createButton('🔵 Цилиндр', () => {
            if (window.meshAnimator) {
                window.meshAnimator.toggleAnimation('cylinder');
            }
        }, '#9C27B0'));

        animationGroup.appendChild(createButton('⏹️ Стоп все', () => {
            if (window.meshAnimator) {
                window.meshAnimator.clearAll();
            }
        }, '#f44336'));

        animationGroup.appendChild(createButton('🔄 Обновить RayCaster', () => {
            if (window.meshAnimator) {
                window.meshAnimator.forceUpdateRayCaster();
            }
        }, '#FF5722'));

        buttonPanel.appendChild(animationGroup);

        // Создаем кнопки с ID для последующего подключения обработчиков
        const perfButton = createButton('Тест производительности', () => {
            console.log('Тест производительности - обработчик не подключен');
        });
        perfButton.id = 'performance-test-button';
        buttonPanel.appendChild(perfButton);

        const clearButton = createButton('Очистить визуализацию', () => {
            console.log('Очистка визуализации - обработчик не подключен');
        });
        clearButton.id = 'clear-visualization-button';
        buttonPanel.appendChild(clearButton);

        // Кнопка переключения сцен
        const urlParams = new URLSearchParams(window.location.search);
        const currentSceneType = urlParams.get('kind') === 'babylon' ? 'WASM' : 'Babylon.js';
        buttonPanel.appendChild(createButton(`Переключить на ${currentSceneType}`, () => {
            const newKind = urlParams.get('kind') === 'babylon' ? '' : 'babylon';
            const newUrl = newKind ? `?kind=${newKind}` : '';
            window.location.href = window.location.pathname + newUrl;
        }));

        document.body.appendChild(buttonPanel);
        return buttonPanel;
    }
}

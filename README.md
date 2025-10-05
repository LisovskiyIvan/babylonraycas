# RayCasts - Babylon.js Demo

Демонстрация интеграции высокопроизводительного WASM модуля RayCaster с Babylon.js для интерактивного ray casting.

## Возможности

- 🚀 **Высокая производительность**: WASM модуль обеспечивает 500,000+ лучей/сек
- 🎯 **Интерактивный ray casting**: Кликайте по объектам для визуализации лучей
- 🔍 **BVH оптимизация**: Использует Bounding Volume Hierarchy для быстрого поиска пересечений
- 📊 **Тест производительности**: Встроенный бенчмарк для измерения скорости
- 🎨 **Визуализация**: Отображение лучей, точек пересечения и нормалей
- 🖱️ **Интерактивность**: Наведение курсора на объекты с подсветкой

## Установка и запуск

### Предварительные требования

1. Убедитесь, что WASM модуль собран:
```bash
cd ../raycasts
wasm-pack build --target bundler
```

2. WASM файлы должны быть скопированы в `src/pkg/`

### Запуск проекта

```bash
# Установка зависимостей
npm install

# Запуск в режиме разработки
npm run dev

# Сборка для продакшена
npm run build
```

## Использование

### Основные функции

1. **Клик по объектам**: Кликните по любому объекту в сцене для выполнения ray casting
2. **Визуализация результатов**: 
   - Красная линия показывает луч
   - Зеленая сфера отмечает точку пересечения
   - Желтая линия показывает нормаль поверхности
3. **Тест производительности**: Нажмите кнопку для тестирования 1000 случайных лучей
4. **Очистка визуализации**: Удаляет все визуальные элементы ray casting

### Управление камерой

- **ЛКМ + перетаскивание**: Поворот камеры
- **Колесо мыши**: Приближение/отдаление
- **ПКМ + перетаскивание**: Панорамирование

## Архитектура

### RayCasterService.ts
TypeScript сервис для работы с WASM модулем:
- Инициализация WASM модуля
- Создание RayCaster из Babylon.js мешей
- Выполнение ray casting операций
- Батчевая обработка лучей

### BabylonUtils.ts
Утилиты для работы с Babylon.js:
- Создание визуализаций лучей и точек пересечения
- Интерактивные элементы управления
- UI компоненты

### main.ts
Основной файл приложения:
- Инициализация Babylon.js сцены
- Настройка обработчиков событий
- Интеграция RayCaster с 3D сценой

## Производительность

При тестировании на сцене с 4 объектами:
- **Одиночный ray cast**: < 0.1 мс
- **1000 лучей**: ~1-3 мс
- **Скорость**: 500,000+ лучей/сек
- **Размер WASM**: ~43KB

## API

### RayCasterService

```typescript
// Инициализация
await rayCasterService.initialize();

// Создание из мешей
rayCasterService.createFromBabylonMeshes(meshes);

// Ray casting
const result = rayCasterService.castRay(origin, direction);

// Батчевая обработка
const results = rayCasterService.castRaysBatch(origins, directions);

// Ray casting от экрана
const result = rayCasterService.castRayFromScreen(scene, screenX, screenY, camera);
```

### Результат HitResult

```typescript
interface HitResult {
    hit: boolean;           // Есть ли пересечение
    distance: number;       // Расстояние до точки пересечения
    point: {                // Точка пересечения
        x: number;
        y: number;
        z: number;
    };
    normal: {               // Нормаль поверхности
        x: number;
        y: number;
        z: number;
    };
}
```

## Отладка

1. Откройте DevTools (F12)
2. Перейдите на вкладку Console
3. Все операции ray casting логируются в консоль
4. Проверьте Network вкладку для загрузки WASM файлов

## Возможные проблемы

### WASM модуль не загружается
- Убедитесь, что файлы в `src/pkg/` существуют
- Проверьте, что сервер запущен (не открывайте файл напрямую)
- Проверьте консоль браузера на ошибки CORS

### Низкая производительность
- Проверьте, что используется release сборка WASM
- Убедитесь, что браузер поддерживает WebAssembly
- Попробуйте в Chrome/Firefox (лучшая поддержка WASM)

### Ошибки TypeScript
- Убедитесь, что установлены все зависимости: `npm install`
- Проверьте версию TypeScript: `npx tsc --version`

## Разработка

### Добавление новых объектов
```typescript
const newMesh = BABYLON.MeshBuilder.CreateBox("newBox", {}, scene);
rayCasterService.createFromBabylonMeshes([...existingMeshes, newMesh]);
```

### Кастомизация визуализации
```typescript
const rayLine = BabylonUtils.createRayVisualization(
    scene, origin, direction, distance, 
    BABYLON.Color3.Custom(), "customRay"
);
```

## Лицензия

MIT License


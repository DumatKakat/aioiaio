import { useEffect, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import * as handPoseDetection from '@tensorflow-models/hand-pose-detection';
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';

function App() {
    const webcamRef = useRef(null);
    const [isIndexExtended, setIsIndexExtended] = useState(false);
    const [modelReady, setModelReady] = useState(false);

    useEffect(() => {
        let detector = null;
        let animationId = null;

        const setup = async () => {
            // Убедимся, что backend инициализирован
            await tf.setBackend('webgl');
            await tf.ready();

            const model = handPoseDetection.SupportedModels.MediaPipeHands;
            const detectorConfig = {
                runtime: 'tfjs', // Важно: tfjs, а не mediapipe
                solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands',
                modelType: 'full'
            };
            detector = await handPoseDetection.createDetector(model, detectorConfig);
            setModelReady(true);
        };

        const detect = async () => {
            if (!detector || !webcamRef.current?.video?.readyState === 4) {
                animationId = requestAnimationFrame(detect);
                return;
            }

            const hands = await detector.estimateHands(webcamRef.current.video);
            if (hands.length > 0) {
                const hand = hands[0];
                const keypoints = hand.keypoints;
                // Индексы указательного пальца: 5-8
                if (keypoints.length >= 9) {
                    const base = keypoints[5];
                    const mid = keypoints[6];
                    const tip = keypoints[8];

                    const distBaseToTip = Math.hypot(tip.x - base.x, tip.y - base.y);
                    const distBaseToMid = Math.hypot(mid.x - base.x, mid.y - base.y);

                    setIsIndexExtended(distBaseToTip > distBaseToMid * 1.5);
                } else {
                    setIsIndexExtended(false);
                }
            } else {
                setIsIndexExtended(false);
            }

            animationId = requestAnimationFrame(detect);
        };

        setup().then(() => {
            // запускаем цикл после инициализации модели
            detect();
        });

        return () => {
            if (animationId) cancelAnimationFrame(animationId);
        };
    }, []);

    return (
        <div>
            <h2>Вытянутый указательный палец: {isIndexExtended ? 'ДА' : 'НЕТ'}</h2>
            {!modelReady && <p>Загрузка модели...</p>}
            <Webcam
                ref={webcamRef}
                audio={false}
                style={{ width: '100%', maxWidth: '500px' }}
            />
        </div>
    );
}

export default App;
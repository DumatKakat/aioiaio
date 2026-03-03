import { useState, useEffect, useRef } from 'react'
import './App.css'
import "@tensorflow/tfjs"
import '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import "@mediapipe/hands"
import * as handpose from "@tensorflow-models/handpose"
// import * as handpose from "@tensorflow-models/hand-pose-detection"
import Webcam from 'react-webcam'

function App() {
  const [count, setCount] = useState(0)
  const webcamRef = useRef(null)
  const canvasRef = useRef(null)
  const [fingerOpen, setFingerOpen] = useState()
  const [currentDrawing, setCurrentDrawing] = useState([])


  useEffect(() => {
    const runHand = async () => {
      const model = await handpose.load();
      // const model = await handpose.SupportedModels.MediaPipeHands;
      // const config = {
      //   runtime: 'mediapipe',
      //   solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands',
      //   modelType: 'lite'
      // }
      // const detector = await handpose.createDetector(model, config)
      setInterval(() => {
        detect(model);
      }, 100)
    }
    runHand()
  }, [])

  const detect = async (model) => {
    if (webcamRef.current !== undefined && webcamRef.current !== null && webcamRef.current.video.readyState === 4) {
      const video = webcamRef.current.video
      const videoWidth = webcamRef.current.video.videoWidth;
      const videoHeight = webcamRef.current.video.videoHeight;

      webcamRef.current.video.width = videoWidth;
      webcamRef.current.video.height = videoHeight;

      canvasRef.current.width = videoWidth;
      canvasRef.current.height = videoHeight;

      const hands = await model.estimateHands(video)
      const canvas = canvasRef.current.getContext('2d');

      // const hands = await model.estimateHands(video)

      console.log(hands);
      // console.log(webcamRef.current.video.readyState);

      drawBox(hands, canvas)
      isFingerOpen(hands)
      // drawFinger()
    }
  }

  const drawFinger = (fingeX, fingerY) => {
    setCurrentDrawing({ points: [{ x: fingeX, y: fingerY }] })
    const update = {
      ...currentDrawing,
      points: [...currentDrawing.points, { x: fingeX, y: fingerY }]
    }
    setCurrentDrawing(update)
  }

  const isFingerOpen = (hands) => {
    console.log(hands);
    if (hands.length > 0) {
      const indexFinger = hands[0].annotations.indexFinger
      // Распознование указательного пальца
      const firstX = indexFinger[0][0];
      const secondX = indexFinger[3][0];
      const firstY = indexFinger[0][1];
      const secondY = indexFinger[3][1];

      const extend = (secondX - firstX) > 20 || (firstY - secondY) > 20

      setFingerOpen(extend)

      if (extend) {
        console.log("Index Finger Open");
        // setFingerOpen(true);
        // setInterval(() => {
        // }, 10)
        // console.log(fingerOpen);
        drawFinger(secondX, secondY)
      } else if ((secondX - firstX) < 20 || (firstY - secondY) < 20) {
        // setFingerOpen(true);
        // console.log(fingerOpen);
      }

      console.log(setCurrentDrawing);

    }

  }

  const drawBox = (hands, canvas) => {
    if (hands.length > 0) {
      hands.forEach((hand) => {
        const keypoints = hand.landmarks;
        const indexFinger = hand.annotations.indexFinger

        // Отрисовка бокса руки
        const handBox = hand.boundingBox
        canvas.strokeStyle = 'rgba(0,255,0,0.5)';
        canvas.lineHeight = 4;
        canvas.strokeRect(handBox.topLeft[0], handBox.topLeft[1], handBox.bottomRight[0] - handBox.topLeft[0], handBox.bottomRight[1] - handBox.topLeft[1]);
        // 

        // Отрисовка точек пальцев
        for (let i = 0; i < keypoints.length; i++) {
          const x = keypoints[i][0];
          const y = keypoints[i][1];

          canvas.beginPath();
          canvas.arc(x, y, 1 /* radius */, 0, 3 * Math.PI);
          canvas.fillStyle = "green";
          canvas.fill();
        }
        // 

        // Отрисовка указательного пальца

        for (let i = 0; i < indexFinger.length; i++) {

          const x = indexFinger[i][0];
          const y = indexFinger[i][1];

          canvas.beginPath();
          canvas.arc(x, y, 5 /* radius */, 0, 3 * Math.PI);
          canvas.fillStyle = "pink";
          canvas.fill();
        }


      });
    }
  }

  return (
    <>
      <div className='flex justify-center items-center w-[640px] h-[480px]'>
        <Webcam ref={webcamRef} className='absolute mr-auto ml-auto left-0 right-0 w-[640px] h-[480px] z-9' />
        <canvas ref={canvasRef} className='absolute mr-auto ml-auto left-0 right-0 w-[640px] h-[480px] z-9 align-text-center' />
      </div>
    </>
  )
}

export default App

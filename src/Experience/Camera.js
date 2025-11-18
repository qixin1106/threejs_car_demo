import * as THREE from "three"
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import Experience from "./Experience.js"

export default class Camera {
    constructor() {
        this.experience = new Experience()
        this.sizes = this.experience.sizes
        this.scene = this.experience.scene
        this.canvas = this.experience.canvas

        // Add testing mode flag
        this.testingMode = false // Set to true for orbit controls, false for chase camera
        this.isChaseCameraActive = !this.testingMode

        // Chase camera parameters
        this.chaseCameraDistance = 30 // Initial camera distance from the car - increased for better visibility
        this.minCameraDistance = 15
        this.maxCameraDistance = 80
        this.cameraHeight = 8 // Increased camera height for better view
        this.dampingFactor = 0.05 // Lower = smoother

        // Vectors for calculations
        this.targetPosition = new THREE.Vector3()
        this.desiredPosition = new THREE.Vector3()
        this.carForward = new THREE.Vector3()
        this.carUp = new THREE.Vector3(0, 1, 0)
        this.carRight = new THREE.Vector3()

        this.setInstance()

        // Enable orbit controls during testing
        if (this.testingMode) {
            this.setOrbitControls()
        } else {
            this.setupChaseCameraControls()
        }
    }

    setInstance() {
        this.instance = new THREE.PerspectiveCamera(
            45, // Increased field of view for better visibility
            this.sizes.width / this.sizes.height,
            0.1,
            1000
        )

        this.instance.position.set(0, 20, 100) // Farther initial position to view the entire scene
        this.instance.lookAt(new THREE.Vector3(0, 0, 0)) // Look at the center of the scene
        this.scene.add(this.instance)
    }

    setOrbitControls() {
        this.controls = new OrbitControls(
            this.instance,
            this.canvas
        )

        this.controls.enableDamping = true
        this.controls.target.set(5, 5, 0) // Target the car's initial position
    }

    setupChaseCameraControls() {
        // Add wheel event listener for camera distance control
        this.canvas.addEventListener('wheel', (event) => {
            event.preventDefault()
            this.chaseCameraDistance -= event.deltaY * 0.01
            this.chaseCameraDistance = Math.max(this.minCameraDistance, Math.min(this.maxCameraDistance, this.chaseCameraDistance))
        })
    }

    updateChaseCamera() {
        if (!this.isChaseCameraActive) return
        
        // If simpleCar or chassisMesh is not available yet, use initial position
        if (!this.experience.simpleCar || !this.experience.simpleCar.chassisMesh) {
            // Set a reasonable default camera position
            const defaultPosition = new THREE.Vector3(5, 15, 40)
            const defaultLookAt = new THREE.Vector3(5, 0, 0)
            this.instance.position.copy(defaultPosition)
            this.instance.lookAt(defaultLookAt)
            return
        }

        const car = this.experience.simpleCar
        const chassis = car.chassisMesh

        // Get car's world position
        chassis.getWorldPosition(this.targetPosition)

        // Get car's forward direction
        chassis.getWorldDirection(this.carForward)
        this.carForward.normalize()

        // Calculate desired camera position
        this.desiredPosition.copy(this.targetPosition)
        this.desiredPosition.addScaledVector(this.carForward, -this.chaseCameraDistance) // Behind the car
        this.desiredPosition.y += this.cameraHeight // Above the car

        // Apply damping smooth
        const deltaTime = this.experience.time.deltaTime / 1000 // Convert to seconds
        const damping = Math.min(1, deltaTime / (deltaTime + this.dampingFactor))
        this.instance.position.lerp(this.desiredPosition, damping)

        // Look at a point slightly ahead of the car
        const lookAtPoint = this.targetPosition.clone()
        lookAtPoint.addScaledVector(this.carForward, 5) // Look 5 units ahead
        this.instance.lookAt(lookAtPoint)
    }

    resize() {
        this.instance.aspect = this.sizes.width / this.sizes.height
        this.instance.updateProjectionMatrix()
    }

    update() {
        // Only update controls if they exist
        if (this.testingMode && this.controls) {
            this.controls.update()
        } else {
            this.updateChaseCamera()
        }
    }
}
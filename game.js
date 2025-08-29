class IRYSCatcher {
  constructor() {
    this.canvas = document.getElementById("gameCanvas")
    this.ctx = this.canvas.getContext("2d")
    this.gameOverScreen = document.getElementById("gameOverScreen")
    this.restartBtn = document.getElementById("restartBtn")

    // Game state
    this.gameRunning = false
    this.score = 0
    this.hearts = 3
    this.gameSpeed = 1

    // Player
    this.basket = {
      x: this.canvas.width / 2 - 40,
      y: this.canvas.height - 80,
      width: 80,
      height: 40,
      speed: 5,
    }

    // Items
    this.items = []
    this.itemSpawnRate = 0.02
    this.badItemChance = 0.2

    // Input
    this.keys = {}
    this.touchX = null

    // Audio context for sound effects
    this.audioContext = null
    this.initAudio()

    this.characterImage = new Image()
    this.characterImage.src = "character.png"
    this.imageLoaded = false
    this.characterImage.onload = () => {
      this.imageLoaded = true
    }

    this.init()
  }

  initAudio() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
    } catch (e) {
      console.log("Web Audio API not supported")
    }
  }

  playSound(frequency, duration, type = "sine") {
    if (!this.audioContext) return

    const oscillator = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext.destination)

    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime)
    oscillator.type = type

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration)

    oscillator.start(this.audioContext.currentTime)
    oscillator.stop(this.audioContext.currentTime + duration)
  }

  init() {
    this.setupEventListeners()
    this.loadHighScore()
    this.startGame()
  }

  setupEventListeners() {
    // Keyboard controls
    document.addEventListener("keydown", (e) => {
      this.keys[e.code] = true
      // Resume audio context on first user interaction
      if (this.audioContext && this.audioContext.state === "suspended") {
        this.audioContext.resume()
      }
    })

    document.addEventListener("keyup", (e) => {
      this.keys[e.code] = false
    })

    // Touch controls
    this.canvas.addEventListener("touchstart", (e) => {
      e.preventDefault()
      const rect = this.canvas.getBoundingClientRect()
      this.touchX = e.touches[0].clientX - rect.left
      // Resume audio context on first user interaction
      if (this.audioContext && this.audioContext.state === "suspended") {
        this.audioContext.resume()
      }
    })

    this.canvas.addEventListener("touchmove", (e) => {
      e.preventDefault()
      const rect = this.canvas.getBoundingClientRect()
      this.touchX = e.touches[0].clientX - rect.left
    })

    this.canvas.addEventListener("touchend", (e) => {
      e.preventDefault()
      this.touchX = null
    })

    // Restart button
    this.restartBtn.addEventListener("click", () => {
      this.startGame()
    })
  }

  startGame() {
    this.gameRunning = true
    this.score = 0
    this.hearts = 3
    this.gameSpeed = 1
    this.items = []
    this.basket.x = this.canvas.width / 2 - 40
    this.gameOverScreen.style.display = "none"
    this.gameLoop()
  }

  gameLoop() {
    if (!this.gameRunning) return

    this.update()
    this.draw()
    requestAnimationFrame(() => this.gameLoop())
  }

  update() {
    // Update basket position
    if (this.keys["ArrowLeft"] && this.basket.x > 0) {
      this.basket.x -= this.basket.speed
    }
    if (this.keys["ArrowRight"] && this.basket.x < this.canvas.width - this.basket.width) {
      this.basket.x += this.basket.speed
    }

    // Touch controls
    if (this.touchX !== null) {
      const targetX = this.touchX - this.basket.width / 2
      if (targetX >= 0 && targetX <= this.canvas.width - this.basket.width) {
        this.basket.x = targetX
      }
    }

    // Spawn items
    if (Math.random() < this.itemSpawnRate) {
      this.spawnItem()
    }

    // Update items
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i]
      item.y += item.speed * this.gameSpeed

      // Remove items that are off screen
      if (item.y > this.canvas.height) {
        this.items.splice(i, 1)
        continue
      }

      // Check collision with basket
      if (this.checkCollision(item, this.basket)) {
        if (item.type === "good") {
          this.score++
          this.playSound(800, 0.1) // Ding sound
        } else {
          this.hearts--
          this.playSound(200, 0.3, "sawtooth") // Buzz sound
          if (this.hearts <= 0) {
            this.gameOver()
          }
        }
        this.items.splice(i, 1)
      }
    }

    // Increase difficulty over time
    this.gameSpeed = 1 + this.score * 0.05
    this.itemSpawnRate = Math.min(0.04, 0.02 + this.score * 0.001)
  }

  spawnItem() {
    const isBad = Math.random() < this.badItemChance
    this.items.push({
      x: Math.random() * (this.canvas.width - 30),
      y: -30,
      width: 30,
      height: 30,
      speed: 2 + Math.random() * 2,
      type: isBad ? "bad" : "good",
    })
  }

  checkCollision(item, basket) {
    return (
      item.x < basket.x + basket.width &&
      item.x + item.width > basket.x &&
      item.y < basket.y + basket.height &&
      item.y + item.height > basket.y
    )
  }

  draw() {
    // Clear canvas
    this.ctx.fillStyle = "#1a1a2e"
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)

    // Draw stars background
    this.drawStars()

    // Draw basket
    this.drawBasket()

    // Draw items
    this.items.forEach((item) => this.drawItem(item))

    // Draw UI
    this.drawUI()
  }

  drawStars() {
    this.ctx.fillStyle = "#ffffff"
    for (let i = 0; i < 50; i++) {
      const x = (i * 37) % this.canvas.width
      const y = (i * 47) % this.canvas.height
      this.ctx.fillRect(x, y, 1, 1)
    }
  }

  drawBasket() {
    // Basket body
    this.ctx.fillStyle = "#8B4513"
    this.ctx.fillRect(this.basket.x, this.basket.y, this.basket.width, this.basket.height)

    // Basket rim
    this.ctx.fillStyle = "#A0522D"
    this.ctx.fillRect(this.basket.x - 5, this.basket.y, this.basket.width + 10, 8)

    // Basket pattern
    this.ctx.strokeStyle = "#654321"
    this.ctx.lineWidth = 2
    for (let i = 0; i < 4; i++) {
      const x = this.basket.x + (i + 1) * (this.basket.width / 5)
      this.ctx.beginPath()
      this.ctx.moveTo(x, this.basket.y)
      this.ctx.lineTo(x, this.basket.y + this.basket.height)
      this.ctx.stroke()
    }
  }

  drawItem(item) {
    if (item.type === "good") {
      if (this.imageLoaded) {
        this.ctx.drawImage(this.characterImage, item.x, item.y, item.width, item.height)
      } else {
        // Fallback while image loads
        this.ctx.fillStyle = "#4ecdc4"
        this.ctx.beginPath()
        this.ctx.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, 0, Math.PI * 2)
        this.ctx.fill()

        this.ctx.fillStyle = "#ffffff"
        this.ctx.font = "bold 16px Arial"
        this.ctx.textAlign = "center"
        this.ctx.fillText("I", item.x + item.width / 2, item.y + item.height / 2 + 6)
      }
    } else {
      // Bad item - red X
      this.ctx.fillStyle = "#ff6b6b"
      this.ctx.beginPath()
      this.ctx.arc(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, 0, Math.PI * 2)
      this.ctx.fill()

      this.ctx.strokeStyle = "#ffffff"
      this.ctx.lineWidth = 3
      this.ctx.beginPath()
      this.ctx.moveTo(item.x + 8, item.y + 8)
      this.ctx.lineTo(item.x + 22, item.y + 22)
      this.ctx.moveTo(item.x + 22, item.y + 8)
      this.ctx.lineTo(item.x + 8, item.y + 22)
      this.ctx.stroke()
    }
  }

  drawUI() {
    // Score
    this.ctx.fillStyle = "#ffffff"
    this.ctx.font = "bold 24px Arial"
    this.ctx.textAlign = "left"
    this.ctx.fillText(`Score: ${this.score}`, 20, 40)

    // Hearts
    this.ctx.textAlign = "right"
    this.ctx.fillText("♥".repeat(this.hearts), this.canvas.width - 20, 40)

    // Speed indicator
    this.ctx.textAlign = "center"
    this.ctx.font = "14px Arial"
    this.ctx.fillText(`Speed: ${this.gameSpeed.toFixed(1)}x`, this.canvas.width / 2, 25)
  }

  gameOver() {
    this.gameRunning = false
    this.playSound(150, 0.5, "sawtooth") // Game over sound

    // Update high score
    const highScore = this.getHighScore()
    if (this.score > highScore) {
      this.saveHighScore(this.score)
    }

    // Show game over screen
    document.getElementById("finalScore").textContent = `Score: ${this.score}`
    document.getElementById("bestScore").textContent = `Your Best Score: ${Math.max(this.score, highScore)}`
    this.gameOverScreen.style.display = "flex"
  }

  getHighScore() {
    return Number.parseInt(localStorage.getItem("irys-catcher-high-score") || "0")
  }

  saveHighScore(score) {
    localStorage.setItem("irys-catcher-high-score", score.toString())
  }

  loadHighScore() {
    const highScore = this.getHighScore()
    document.getElementById("bestScore").textContent = `Your Best Score: ${highScore}`
  }
}

// Start the game when the page loads
window.addEventListener("load", () => {
  new IRYSCatcher()
})

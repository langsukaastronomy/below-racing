const CAR_NAMES = ("Below Sedan GT,Nissan GTR R35,Nissan GTR R34,Toyota Supra MK4,Mazda RX-7,Nissan Silvia S15,Toyota AE86,Honda NSX,Honda Civic Type R,Subaru WRX STI,Mitsubishi Evo X," +
"Lamborghini Huracan,Lamborghini Aventador,Ferrari 488,McLaren 720S,Porsche 911 GT3,Bugatti Chiron,Koenigsegg Jesko,Pagani Huayra," +
"Ford Mustang GT,Dodge Challenger Hellcat,Chevrolet Camaro,Dodge Charger," +
"BMW M4,BMW M3,Mercedes AMG GT,Audi RS7,Toyota GR86,Nissan 370Z,Ford Raptor,Tesla Model S Plaid,Rolls Royce Wraith,Range Rover," +
"Lexus LFA,Mazda MX-5,Porsche Taycan,Audi R8,Ford GT,Dodge Viper,Aston Martin DB11").split(",");
const CARS = CAR_NAMES.map((name, i) => ({
  id: i, name,
  speed: 55 + ((i * 37) % 45), accel: 55 + ((i * 53) % 45),
  handling: 55 + ((i * 29) % 45), drift: 55 + ((i * 41) % 45)
}));
const COLORS = [0x111111, 0xe5e5e5, 0xe63946, 0xff7a00, 0xffd60a, 0x2ecc71, 0x00b4d8, 0x3a5cff, 0x9b5de5, 0xff5fa2];

const effStats = c => ({
  speed: Math.min(100, Math.round(c.speed + UPGRADES.mesin + UPGRADES.turbo * .5)),
  accel: Math.min(100, Math.round(c.accel + UPGRADES.turbo + UPGRADES.mesin * .5)),
  handling: Math.min(100, Math.round(c.handling + UPGRADES.ban + UPGRADES.suspensi * .5)),
  drift: Math.min(100, Math.round(c.drift + UPGRADES.suspensi + UPGRADES.ban * .5))
});

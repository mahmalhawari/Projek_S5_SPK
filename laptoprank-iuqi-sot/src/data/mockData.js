/**
 * Data laptop lokal ilustratif untuk prototipe.
 * Angka spesifikasi dan benchmark di bawah ini data dummy, bukan listing atau
 * klaim spesifikasi produk yang telah diverifikasi.
 */
export const MOCK_LAPTOPS = [
  {
    id: 'lap-01', name: 'Laptop A', model: 'Laptop A', brand: 'Contoh',
    isDemo: true, researchEligible: true, dataStatus: 'illustrative',
    price: 5500000, processorScore: 3, processorBenchmark: 8200,
    processorName: 'Rubrik ilustratif 3/5', ram: 8, ssd: 512,
    batteryMah: 4500, weight: 1.6,
    resolutionScore: 3, panelScore: 3, brightnessScore: 3, displayScore: 3,
    screenResolution: '1920 × 1080 (contoh)', panelType: 'IPS (contoh)', screenBrightness: 250,
    specs: { cpuDetail: 'Skor prosesor ilustratif', screen: 'Contoh FHD IPS', weight: '1,6 kg', ports: 'Contoh' },
    description: 'Alternatif data dummy untuk menunjukkan perhitungan SAW.'
  },
  {
    id: 'lap-02', name: 'Laptop B', model: 'Laptop B', brand: 'Contoh',
    isDemo: true, researchEligible: true, dataStatus: 'illustrative',
    price: 7000000, processorScore: 4, processorBenchmark: 12800,
    processorName: 'Rubrik ilustratif 4/5', ram: 16, ssd: 512,
    batteryMah: 5000, weight: 1.5,
    resolutionScore: 3, panelScore: 4, brightnessScore: 3, displayScore: 10 / 3,
    screenResolution: '1920 × 1080 (contoh)', panelType: 'IPS (contoh)', screenBrightness: 300,
    specs: { cpuDetail: 'Skor prosesor ilustratif', screen: 'Contoh FHD IPS', weight: '1,5 kg', ports: 'Contoh' },
    description: 'Alternatif data dummy dengan kapasitas RAM dan skor prosesor lebih tinggi.'
  },
  {
    id: 'lap-03', name: 'Laptop C', model: 'Laptop C', brand: 'Contoh',
    isDemo: true, researchEligible: true, dataStatus: 'illustrative',
    price: 6000000, processorScore: 3, processorBenchmark: 7600,
    processorName: 'Rubrik ilustratif 3/5', ram: 8, ssd: 256,
    batteryMah: 4200, weight: 1.4,
    resolutionScore: 3, panelScore: 3, brightnessScore: 2, displayScore: 8 / 3,
    screenResolution: '1920 × 1080 (contoh)', panelType: 'IPS (contoh)', screenBrightness: 220,
    specs: { cpuDetail: 'Skor prosesor ilustratif', screen: 'Contoh FHD IPS', weight: '1,4 kg', ports: 'Contoh' },
    description: 'Alternatif data dummy untuk membandingkan kapasitas penyimpanan.'
  },
  {
    id: 'lap-04', name: 'Laptop D', model: 'Laptop D', brand: 'Contoh',
    isDemo: true, researchEligible: true, dataStatus: 'illustrative',
    price: 8000000, processorScore: 5, processorBenchmark: 15500,
    processorName: 'Rubrik ilustratif 5/5', ram: 16, ssd: 1024,
    batteryMah: 6000, weight: 1.8,
    resolutionScore: 4, panelScore: 4, brightnessScore: 4, displayScore: 4,
    screenResolution: '2560 × 1440 (contoh)', panelType: 'IPS (contoh)', screenBrightness: 350,
    specs: { cpuDetail: 'Skor prosesor ilustratif', screen: 'Contoh QHD IPS', weight: '1,8 kg', ports: 'Contoh' },
    description: 'Alternatif data dummy dengan spesifikasi ilustratif lebih tinggi dan harga lebih besar.'
  }
];

export function getAllLaptops() {
  return MOCK_LAPTOPS;
}

export function getResearchLaptops() {
  return MOCK_LAPTOPS;
}

require('dotenv').config();
const mongoose = require('mongoose');
const Branch = require('./models/Branch');
const Product = require('./models/Product');
const User = require('./models/User');
const Inventory = require('./models/Inventory');
const { ROLES } = require('./config/constants');

// MongoDB connection
const MONGO_URI = 'mongodb://localhost:27017/branchshop';

// Connect to MongoDB
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
        process.exit(1);
    });

// Branch data
const branches = [
    { 
        name: 'Dhaka Central', 
        code: 'DHK-01', 
        address: { street: 'Gulshan 1', city: 'Dhaka', country: 'Bangladesh' }, 
        status: 'active',
        phone: '+880 1711-100100',
        email: 'dhaka@branchshop.com'
    },
    { 
        name: 'Chittagong Branch', 
        code: 'CTG-01', 
        address: { street: 'Agrabad', city: 'Chittagong', country: 'Bangladesh' }, 
        status: 'active',
        phone: '+880 1711-100200',
        email: 'ctg@branchshop.com'
    },
    { 
        name: 'Sylhet Branch', 
        code: 'SYL-01', 
        address: { street: 'Zindabazar', city: 'Sylhet', country: 'Bangladesh' }, 
        status: 'active',
        phone: '+880 1711-100300',
        email: 'sylhet@branchshop.com'
    },
    { 
        name: 'Rajshahi Branch', 
        code: 'RAJ-01', 
        address: { street: 'Shaheb Bazar', city: 'Rajshahi', country: 'Bangladesh' }, 
        status: 'active',
        phone: '+880 1711-100400',
        email: 'rajshahi@branchshop.com'
    },
    { 
        name: 'Khulna Branch', 
        code: 'KHL-01', 
        address: { street: 'Sonadanga', city: 'Khulna', country: 'Bangladesh' }, 
        status: 'active',
        phone: '+880 1711-100500',
        email: 'khulna@branchshop.com'
    }
];

// Product data
const products = [
    { name: 'Samsung Galaxy S23', category: 'Electronics', sku: 'SGS23-001', costPrice: 85000, price: 92000 },
    { name: 'Apple iPhone 14', category: 'Electronics', sku: 'IPH14-001', costPrice: 95000, price: 105000 },
    { name: 'Dell Laptop XPS 15', category: 'Electronics', sku: 'DXP15-001', costPrice: 120000, price: 135000 },
    { name: 'Sony Headphones WH-1000XM5', category: 'Electronics', sku: 'SWH5-001', costPrice: 25000, price: 28000 },
    { name: 'Apple Watch Series 8', category: 'Electronics', sku: 'AWS8-001', costPrice: 45000, price: 52000 },
    { name: 'Samsung Smart TV 55"', category: 'Electronics', sku: 'SST55-001', costPrice: 65000, price: 72000 },
    { name: 'Canon EOS R6 Camera', category: 'Electronics', sku: 'CER6-001', costPrice: 180000, price: 195000 },
    { name: 'PlayStation 5', category: 'Gaming', sku: 'PS5-001', costPrice: 55000, price: 62000 },
    { name: 'Xbox Series X', category: 'Gaming', sku: 'XSX-001', costPrice: 52000, price: 58000 },
    { name: 'Nintendo Switch OLED', category: 'Gaming', sku: 'NSW-001', costPrice: 38000, price: 42000 },
    { name: 'HP Printer LaserJet', category: 'Electronics', sku: 'HPL-001', costPrice: 18000, price: 21000 },
    { name: 'Logitech Gaming Mouse', category: 'Accessories', sku: 'LGM-001', costPrice: 3500, price: 4200 },
    { name: 'Mechanical Keyboard RGB', category: 'Accessories', sku: 'MKR-001', costPrice: 4500, price: 5500 },
    { name: 'Samsung SSD 1TB', category: 'Storage', sku: 'SSD1-001', costPrice: 9000, price: 10500 },
    { name: 'External HDD 2TB', category: 'Storage', sku: 'HDD2-001', costPrice: 6500, price: 7500 }
];

// Employee data
const employees = [
    { name: 'Rimu Ahmed', email: 'rimu@branchshop.com', password: 'password123', phone: '+880 1711-111111' },
    { name: 'Ashik Rahman', email: 'ashik@branchshop.com', password: 'password123', phone: '+880 1711-222222' },
    { name: 'Ferdous Khan', email: 'ferdous@branchshop.com', password: 'password123', phone: '+880 1711-333333' },
    { name: 'Rakib Hasan', email: 'rakib@branchshop.com', password: 'password123', phone: '+880 1711-444444' },
    { name: 'Jihad Islam', email: 'jihad@branchshop.com', password: 'password123', phone: '+880 1711-555555' }
];

// Inventory quantities for each branch (varying amounts)
const inventoryRanges = [
    { min: 20, max: 50 },  // Dhaka - highest stock
    { min: 15, max: 40 },  // Chittagong
    { min: 10, max: 30 },  // Sylhet
    { min: 12, max: 35 },  // Rajshahi
    { min: 8, max: 25 }    // Khulna - lowest stock
];

async function seedDatabase() {
    try {
        console.log('\n🌱 Starting database seeding...\n');

        // Get or create admin user
        console.log('👤 Getting admin user...');
        let admin = await User.findOne({ role: ROLES.ADMIN });
        if (!admin) {
            admin = await User.create({
                name: 'Admin User',
                email: 'sarkar.showrav19@gmail.com',
                password: 'admin123',
                role: ROLES.ADMIN,
                isActive: true
            });
            console.log('✅ Created admin user');
        } else {
            console.log('✅ Found existing admin user');
        }
        console.log();

        // Clear existing data (except admin)
        console.log('🗑️  Clearing existing data...');
        await Branch.deleteMany({});
        await Product.deleteMany({});
        await User.deleteMany({ role: ROLES.EMPLOYEE });
        await Inventory.deleteMany({});
        console.log('✅ Cleared existing data\n');

        // Create branches
        console.log('🏢 Creating branches...');
        const branchDocs = branches.map(b => ({ ...b, createdBy: admin._id }));
        const createdBranches = await Branch.insertMany(branchDocs);
        console.log(`✅ Created ${createdBranches.length} branches\n`);

        // Create products
        console.log('📦 Creating products...');
        const productDocs = products.map(p => ({ ...p, createdBy: admin._id }));
        const createdProducts = await Product.insertMany(productDocs);
        console.log(`✅ Created ${createdProducts.length} products\n`);

        // Create employees and assign to branches
        console.log('👥 Creating employees...');
        const createdEmployees = [];
        for (let i = 0; i < employees.length; i++) {
            const employee = await User.create({
                ...employees[i],
                role: ROLES.EMPLOYEE,
                branch: createdBranches[i]._id,
                isActive: true
            });
            createdEmployees.push(employee);
            console.log(`   ✓ ${employee.name} → ${createdBranches[i].name}`);
        }
        console.log(`✅ Created ${createdEmployees.length} employees\n`);

        // Create inventory for each branch
        console.log('📊 Creating inventory for branches...');
        let totalInventory = 0;
        
        for (let i = 0; i < createdBranches.length; i++) {
            const branch = createdBranches[i];
            const inventoryRange = inventoryRanges[i];
            let branchInventoryCount = 0;

            console.log(`\n   📍 ${branch.name}:`);

            for (const product of createdProducts) {
                const quantity = Math.floor(Math.random() * (inventoryRange.max - inventoryRange.min + 1)) + inventoryRange.min;
                
                await Inventory.create({
                    product: product._id,
                    branch: branch._id,
                    quantity: quantity,
                    minStock: Math.floor(quantity * 0.2),
                    maxStock: Math.floor(quantity * 2),
                    reorderPoint: Math.floor(quantity * 0.3)
                });

                branchInventoryCount++;
                totalInventory++;
                console.log(`      • ${product.name}: ${quantity} units`);
            }

            console.log(`   ✅ Added ${branchInventoryCount} products to ${branch.name}`);
        }

        console.log(`\n✅ Created ${totalInventory} inventory records\n`);

        // Summary
        console.log('📊 SEEDING SUMMARY:');
        console.log('=' .repeat(50));
        console.log(`   Branches:   ${createdBranches.length}`);
        console.log(`   Products:   ${createdProducts.length}`);
        console.log(`   Employees:  ${createdEmployees.length}`);
        console.log(`   Inventory:  ${totalInventory} records`);
        console.log('=' .repeat(50));
        console.log('\n✨ Database seeding completed successfully!\n');

        console.log('👤 Employee Login Credentials:');
        console.log('─'.repeat(50));
        employees.forEach((emp, i) => {
            console.log(`   ${emp.name}:`);
            console.log(`      Email: ${emp.email}`);
            console.log(`      Password: ${emp.password}`);
            console.log(`      Branch: ${createdBranches[i].name}\n`);
        });

        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding error:', error);
        process.exit(1);
    }
}

// Run seeding
seedDatabase();

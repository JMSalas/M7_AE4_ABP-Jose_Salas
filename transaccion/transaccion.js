import { pool } from '../db/pool.js';
import chalk from 'chalk';

export async function realizarTransaccion(rut, nombreCliente, detallesPedido) {
    // Conexión mediante pool.connect() y uso del client para ejecutar consultas/queries
    const client = await pool.connect();

    try {
        // Iniciar Transacción
        await client.query('BEGIN');
        console.log(chalk.blueBright('\nTransacción iniciada: BEGIN\n'));

        // Crear un nuevo cliente
        const queryCliente = 'INSERT INTO clientes (rut, nombre) VALUES ($1, $2) RETURNING cliente_id';
        const resCliente = await client.query(queryCliente, [rut, nombreCliente]);
        const clienteId = resCliente.rows[0].cliente_id;
        console.log(`Nuevo cliente creado con ID: ${clienteId}`);

        // Registrar un pedido para el nuevo cliente
        const queryPedido = 'INSERT INTO pedidos (cliente_id) VALUES ($1) RETURNING pedido_id';
        const resPedido = await client.query(queryPedido, [clienteId]);
        const pedidoId = resPedido.rows[0].pedido_id;
        console.log(`\nInicializando pedido con ID: ${pedidoId}`);

        // Recorrer y procesar los detalles del pedido
        for (const item of detallesPedido) {
            const { producto_id, cantidad } = item;
            console.log(`\nProcesando producto ID ${producto_id} / Cantidad ${cantidad}`);

            // Verificar la existencia del producto y obtener el stock actual
            const queryVerificarProducto = 'SELECT stock FROM productos WHERE producto_id = $1';
            const resVerificar = await client.query(queryVerificarProducto, [producto_id]);

            if (resVerificar.rowCount === 0) {
                // Si no se encuentra ninguna fila, el producto_id es desconocido
                const mensaje = `Producto con ID ${producto_id} desconocido o inexistente.`;
                console.log(chalk.redBright(mensaje));
                throw new Error(`Producto con ID ${producto_id} desconocido o inexistente.`);
            }

            const stockActual = resVerificar.rows[0].stock;

            if (stockActual < cantidad) {
                // Si la cantidad actual es menor que la pedida, hay stock insuficiente
                const mensaje = `Stock insuficiente para el producto ID ${producto_id}. Stock actual: ${stockActual}, Cantidad pedida: ${cantidad}.`;
                console.log(chalk.redBright(mensaje));
                throw new Error(mensaje);
            }

            // Si el producto existe y hay stock, realizar la actualización
            const queryActualizarStock = 'UPDATE productos SET stock = stock - $1 WHERE producto_id = $2 RETURNING producto_id';
            await client.query(queryActualizarStock, [cantidad, producto_id]);

            console.log(`Stock actualizado para producto ID ${producto_id}.`);

            // Registrar detalle del pedido
            const queryDetalle = 'INSERT INTO detalles_pedido (pedido_id, producto_id, cantidad) VALUES ($1, $2, $3)';
            await client.query(queryDetalle, [pedidoId, producto_id, cantidad]);
            console.log(`Detalle de pedido registrado para producto ID ${producto_id}.`);
        }

        // Finalizar Transacción Exitosa con COMMIT
        await client.query('COMMIT');
        console.log(chalk.greenBright('\nTransacción Finalizada: COMMIT'));
        return { success: true, message: `Transacción completada para ID Cliente: ${clienteId} y ID Pedido: ${pedidoId}`, idCliente: clienteId};

    } catch (error) {
        if (error.message.includes("clientes_rut_key")){
            error.message = "Cliente con rut ya existente";
            console.log(chalk.redBright(error.message))
        }

        // En caso de error hacer ROLLBACK de cambios
        await client.query('ROLLBACK');
        console.log(chalk.redBright('\nTransacción Cancelada: ROLLBACK'));
        return { success: false, message: `Transacción fallida: ${error.message}` };

    } finally {
        // Asegurarse de liberar el client en todos los casos
        client.release();
        console.log(chalk.green('Cliente de conexión liberado.'));
    }
}
